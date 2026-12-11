import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { schema, type Database } from '../database/database';
import { FakeRegistryChain } from '../testing/fake-registry-chain';
import { createTestDatabase } from '../testing/test-database';
import { IndexerService, type IndexerOptions } from './indexer.service';

const CONTRACT = '0x48c6759Fa1D16d00510D99D6930eFF15F10B600F';

const baseOptions: IndexerOptions = {
  enabled: false,
  contractAddress: CONTRACT,
  startBlock: 100,
  confirmations: 3,
  batchSize: 10,
  pollIntervalMs: 10,
  reorgDepth: 20,
};

describe('IndexerService', () => {
  let db: Database;
  let close: () => Promise<void>;
  let chain: FakeRegistryChain;

  beforeEach(async () => {
    ({ db, close } = await createTestDatabase());
    chain = new FakeRegistryChain();
  });

  afterEach(async () => {
    await close();
  });

  function createIndexer(options: Partial<IndexerOptions> = {}) {
    return new IndexerService(db, chain, { ...baseOptions, ...options });
  }

  async function syncToHead(indexer: IndexerService) {
    for (let i = 0; i < 1000; i++) {
      if ((await indexer.tick()) === 'caught-up') return;
    }
    throw new Error('Indexer did not catch up');
  }

  const allAgents = () => db.select().from(schema.agents).orderBy(schema.agents.id);
  const allEvents = () => db.select().from(schema.agentEvents);

  it('waits for confirmations before indexing a block', async () => {
    const indexer = createIndexer();
    chain.register(0, 105);

    chain.head = 107;
    await syncToHead(indexer);
    expect(await allAgents()).toHaveLength(0);

    chain.head = 108;
    await syncToHead(indexer);
    const agents = await allAgents();
    expect(agents).toHaveLength(1);
    expect(agents[0]).toMatchObject({ id: 0, name: 'Agent 0', isActive: true });
    expect(agents[0].owner).toBe('0x00000000000000000000000000000000000000a1');
  });

  it('walks the chain in batches and records the cursor', async () => {
    const indexer = createIndexer({ batchSize: 10 });
    chain.register(0, 103);
    chain.register(1, 135);
    chain.head = 200;

    expect(await indexer.tick()).toBe('behind');
    expect(await allAgents()).toHaveLength(1);

    await syncToHead(indexer);
    expect(await allAgents()).toHaveLength(2);
    expect(await indexer.getStatus()).toEqual({ lastIndexedBlock: 197, chainHead: 200, lag: 3 });
  });

  it('applies updates and deactivations', async () => {
    const indexer = createIndexer();
    chain.register(0, 101);
    chain.update(0, 102, { name: 'Renamed', capabilities: ['chat', 'vision'] });
    chain.update(0, 104, { isActive: false });
    chain.head = 120;

    await syncToHead(indexer);

    const [agent] = await allAgents();
    expect(agent).toMatchObject({ name: 'Renamed', capabilities: ['chat', 'vision'], isActive: false });
    expect((await allEvents()).map((event) => event.type).sort()).toEqual([
      'deactivated',
      'registered',
      'updated',
    ]);
  });

  it('tracks the response signer through registration and rotation', async () => {
    const indexer = createIndexer();
    const signer = '0x00000000000000000000000000000000000000Bb';
    chain.register(0, 101, { signer });
    chain.head = 110;
    await syncToHead(indexer);
    expect((await allAgents())[0].signer).toBe(signer.toLowerCase());

    chain.update(0, 111, { signer: null });
    chain.head = 120;
    await syncToHead(indexer);

    expect((await allAgents())[0].signer).toBeNull();
    expect((await allEvents()).map((event) => event.type).sort()).toEqual(['registered', 'signer_updated']);
  });

  it('is idempotent when a range is processed twice', async () => {
    const indexer = createIndexer();
    chain.register(0, 101);
    chain.register(1, 102);
    chain.head = 120;
    await syncToHead(indexer);

    await db
      .update(schema.indexerCursors)
      .set({ blockNumber: 99, blockHash: null })
      .where(eq(schema.indexerCursors.contractAddress, CONTRACT.toLowerCase()));
    await syncToHead(indexer);

    expect(await allAgents()).toHaveLength(2);
    expect(await allEvents()).toHaveLength(2);
  });

  it('rewinds on a reorg and drops agents that no longer exist', async () => {
    const indexer = createIndexer();
    chain.register(0, 101);
    chain.register(1, 110);
    chain.head = 120;
    await syncToHead(indexer);
    expect(await allAgents()).toHaveLength(2);

    chain.reorgFrom(110, [1]);
    chain.head = 125;
    await syncToHead(indexer);

    const agents = await allAgents();
    expect(agents.map((agent) => agent.id)).toEqual([0]);
    expect((await allEvents()).map((event) => event.agentId)).toEqual([0]);
    expect((await indexer.getStatus()).lastIndexedBlock).toBe(122);
  });

  it('refuses to index into a database built for another contract', async () => {
    await db.insert(schema.indexerCursors).values({
      contractAddress: '0x0000000000000000000000000000000000000001',
      blockNumber: 50,
    });
    chain.head = 120;

    await expect(createIndexer().tick()).rejects.toThrow(/fresh database per contract/);
  });
});
