import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { IndexerStatusDto } from '@verichain-nexus/types';
import { eq, gt, inArray, ne } from 'drizzle-orm';
import type { ChainAgent, RegistryChain } from '../chain/registry-chain';
import { REGISTRY_CHAIN } from '../chain/registry-chain';
import { DATABASE, schema, type Database } from '../database/database';

export interface IndexerOptions {
  enabled: boolean;
  contractAddress: string;
  startBlock: number;
  confirmations: number;
  batchSize: number;
  pollIntervalMs: number;
  reorgDepth: number;
}

export const INDEXER_OPTIONS = Symbol('INDEXER_OPTIONS');

interface Cursor {
  blockNumber: number;
  blockHash: string | null;
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

@Injectable()
export class IndexerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(IndexerService.name);
  private readonly contractAddress: string;
  private running = false;
  private loop: Promise<void> | null = null;
  private timer: NodeJS.Timeout | null = null;
  private wake: (() => void) | null = null;
  private chainHead: number | null = null;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(REGISTRY_CHAIN) private readonly chain: RegistryChain,
    @Inject(INDEXER_OPTIONS) private readonly options: IndexerOptions,
  ) {
    this.contractAddress = options.contractAddress.toLowerCase();
  }

  onApplicationBootstrap() {
    if (this.options.enabled) this.start();
  }

  async onApplicationShutdown() {
    await this.stop();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.loop = this.run();
    this.logger.log(`Indexing ${this.contractAddress} from block ${this.options.startBlock}`);
  }

  async stop() {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.wake?.();
    await this.loop;
  }

  async getStatus(): Promise<IndexerStatusDto> {
    const [cursor] = await this.db
      .select({ blockNumber: schema.indexerCursors.blockNumber })
      .from(schema.indexerCursors)
      .where(eq(schema.indexerCursors.contractAddress, this.contractAddress));

    const lastIndexedBlock = cursor?.blockNumber ?? null;
    const lag =
      lastIndexedBlock !== null && this.chainHead !== null
        ? Math.max(0, this.chainHead - lastIndexedBlock)
        : null;
    return { lastIndexedBlock, chainHead: this.chainHead, lag };
  }

  async tick(): Promise<'caught-up' | 'behind'> {
    const head = await this.chain.getBlockNumber();
    this.chainHead = head;
    const safeHead = head - this.options.confirmations;
    const cursor = await this.loadCursor();

    if (cursor.blockHash !== null) {
      const canonicalHash = await this.chain.getBlockHash(cursor.blockNumber);
      if (canonicalHash !== cursor.blockHash) {
        await this.rewind(cursor.blockNumber, safeHead);
        return 'behind';
      }
    }

    if (cursor.blockNumber >= safeHead) return 'caught-up';

    const fromBlock = cursor.blockNumber + 1;
    const toBlock = Math.min(fromBlock + this.options.batchSize - 1, safeHead);
    const logs = await this.chain.getLogs(fromBlock, toBlock);
    const touchedIds = [...new Set(logs.map((log) => log.agentId))];

    const [snapshots, toBlockHash] = await Promise.all([
      touchedIds.length > 0
        ? this.chain.readAgents(touchedIds, safeHead)
        : Promise.resolve(new Map<number, ChainAgent | null>()),
      this.chain.getBlockHash(toBlock),
    ]);

    await this.db.transaction(async (tx) => {
      if (logs.length > 0) {
        await tx
          .insert(schema.agentEvents)
          .values(logs.map((log) => ({ ...log })))
          .onConflictDoNothing();
      }
      await this.applySnapshots(tx, snapshots, safeHead);
      await this.saveCursor(tx, { blockNumber: toBlock, blockHash: toBlockHash });
    });

    if (logs.length > 0) {
      this.logger.log(`Blocks ${fromBlock}-${toBlock}: ${logs.length} events, ${touchedIds.length} agents`);
    }
    return toBlock < safeHead ? 'behind' : 'caught-up';
  }

  private async rewind(fromBlock: number, safeHead: number) {
    const target = Math.max(this.options.startBlock - 1, fromBlock - this.options.reorgDepth);
    this.logger.warn(`Reorg detected at block ${fromBlock}, rewinding to ${target}`);

    const affected = await this.db
      .selectDistinct({ agentId: schema.agentEvents.agentId })
      .from(schema.agentEvents)
      .where(gt(schema.agentEvents.blockNumber, target));
    const affectedIds = affected.map((row) => row.agentId);

    const [snapshots, targetHash] = await Promise.all([
      affectedIds.length > 0
        ? this.chain.readAgents(affectedIds, safeHead)
        : Promise.resolve(new Map<number, ChainAgent | null>()),
      target >= this.options.startBlock ? this.chain.getBlockHash(target) : Promise.resolve(null),
    ]);

    await this.db.transaction(async (tx) => {
      await tx.delete(schema.agentEvents).where(gt(schema.agentEvents.blockNumber, target));
      await this.applySnapshots(tx, snapshots, safeHead);
      await this.saveCursor(tx, { blockNumber: target, blockHash: targetHash });
    });
  }

  private async applySnapshots(tx: Tx, snapshots: Map<number, ChainAgent | null>, syncedAtBlock: number) {
    const missing: number[] = [];
    for (const [id, agent] of snapshots) {
      if (agent === null) {
        missing.push(id);
        continue;
      }
      const values = {
        name: agent.name,
        description: agent.description,
        endpoint: agent.endpoint,
        capabilities: agent.capabilities,
        owner: agent.owner.toLowerCase(),
        signer: agent.signer?.toLowerCase() ?? null,
        isActive: agent.isActive,
        createdAt: agent.createdAt,
        updatedAt: new Date(),
        syncedAtBlock,
      };
      await tx
        .insert(schema.agents)
        .values({ id, ...values })
        .onConflictDoUpdate({ target: schema.agents.id, set: values });
    }
    if (missing.length > 0) {
      await tx.delete(schema.agents).where(inArray(schema.agents.id, missing));
    }
  }

  private async loadCursor(): Promise<Cursor> {
    const [foreign] = await this.db
      .select({ contractAddress: schema.indexerCursors.contractAddress })
      .from(schema.indexerCursors)
      .where(ne(schema.indexerCursors.contractAddress, this.contractAddress))
      .limit(1);
    if (foreign) {
      throw new Error(
        `Database already holds data for contract ${foreign.contractAddress}. Use a fresh database per contract.`,
      );
    }

    const [cursor] = await this.db
      .select({ blockNumber: schema.indexerCursors.blockNumber, blockHash: schema.indexerCursors.blockHash })
      .from(schema.indexerCursors)
      .where(eq(schema.indexerCursors.contractAddress, this.contractAddress));
    return cursor ?? { blockNumber: this.options.startBlock - 1, blockHash: null };
  }

  private async saveCursor(tx: Tx, cursor: Cursor) {
    const values = { ...cursor, updatedAt: new Date() };
    await tx
      .insert(schema.indexerCursors)
      .values({ contractAddress: this.contractAddress, ...values })
      .onConflictDoUpdate({ target: schema.indexerCursors.contractAddress, set: values });
  }

  private async run() {
    while (this.running) {
      let state: 'caught-up' | 'behind' = 'caught-up';
      try {
        state = await this.tick();
      } catch (error) {
        this.logger.error(`Indexing failed: ${error instanceof Error ? error.message : String(error)}`);
      }
      if (state === 'caught-up' && this.running) await this.sleep(this.options.pollIntervalMs);
    }
  }

  private sleep(ms: number) {
    return new Promise<void>((resolve) => {
      this.wake = resolve;
      this.timer = setTimeout(resolve, ms);
    });
  }
}
