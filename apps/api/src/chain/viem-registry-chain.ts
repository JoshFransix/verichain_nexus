import { agentRegistryAbi } from '@verichain-nexus/contracts';
import type { AgentEventType } from '@verichain-nexus/types';
import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  getAbiItem,
  http,
  zeroAddress,
  type Address,
  type PublicClient,
} from 'viem';
import { sepolia } from 'viem/chains';
import type { ChainAgent, RegistryChain, RegistryLog } from './registry-chain';

const eventTypes: Record<string, AgentEventType> = {
  AgentRegistered: 'registered',
  AgentUpdated: 'updated',
  AgentDeactivated: 'deactivated',
  AgentSignerUpdated: 'signer_updated',
};

const registryEvents = [
  getAbiItem({ abi: agentRegistryAbi, name: 'AgentRegistered' }),
  getAbiItem({ abi: agentRegistryAbi, name: 'AgentUpdated' }),
  getAbiItem({ abi: agentRegistryAbi, name: 'AgentDeactivated' }),
  getAbiItem({ abi: agentRegistryAbi, name: 'AgentSignerUpdated' }),
];

export class ViemRegistryChain implements RegistryChain {
  private readonly client: PublicClient;

  constructor(
    rpcUrl: string,
    private readonly address: Address,
  ) {
    this.client = createPublicClient({
      chain: sepolia,
      transport: http(rpcUrl, { retryCount: 3, timeout: 15_000 }),
      batch: { multicall: true },
    });
  }

  async getBlockNumber(): Promise<number> {
    return Number(await this.client.getBlockNumber({ cacheTime: 0 }));
  }

  async getBlockHash(blockNumber: number): Promise<string | null> {
    const block = await this.client.getBlock({ blockNumber: BigInt(blockNumber) }).catch(() => null);
    return block?.hash ?? null;
  }

  async getLogs(fromBlock: number, toBlock: number): Promise<RegistryLog[]> {
    const logs = await this.client.getLogs({
      address: this.address,
      events: registryEvents,
      fromBlock: BigInt(fromBlock),
      toBlock: BigInt(toBlock),
      strict: true,
    });

    return logs
      .filter((log) => log.blockHash && log.transactionHash && log.logIndex !== null)
      .map((log) => ({
        type: eventTypes[log.eventName],
        agentId: Number(log.args.id),
        blockNumber: Number(log.blockNumber),
        blockHash: log.blockHash as string,
        transactionHash: log.transactionHash as string,
        logIndex: log.logIndex as number,
      }));
  }

  async readAgents(ids: number[], blockNumber: number): Promise<Map<number, ChainAgent | null>> {
    const results = await this.client.multicall({
      blockNumber: BigInt(blockNumber),
      allowFailure: true,
      contracts: ids.map((id) => ({
        address: this.address,
        abi: agentRegistryAbi,
        functionName: 'getAgentById' as const,
        args: [BigInt(id)] as const,
      })),
    });

    const agents = new Map<number, ChainAgent | null>();
    results.forEach((result, i) => {
      const id = ids[i];
      if (result.status === 'success') {
        const agent = result.result;
        agents.set(id, {
          id,
          name: agent.name,
          description: agent.description,
          endpoint: agent.endpoint,
          capabilities: [...agent.capabilities],
          owner: agent.owner,
          signer: agent.signer === zeroAddress ? null : agent.signer,
          isActive: agent.isActive,
          createdAt: new Date(Number(agent.createdAt) * 1000),
        });
      } else if (isAgentNotFound(result.error)) {
        agents.set(id, null);
      } else {
        throw result.error;
      }
    });
    return agents;
  }
}

function isAgentNotFound(error: unknown): boolean {
  if (!(error instanceof BaseError)) return false;
  const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
  return revert instanceof ContractFunctionRevertedError && revert.data?.errorName === 'AgentNotFound';
}
