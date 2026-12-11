import type { AgentEventType } from '@verichain-nexus/types';
import type { ChainAgent, RegistryChain, RegistryLog } from '../chain/registry-chain';

export class FakeRegistryChain implements RegistryChain {
  head = 0;
  readonly agents = new Map<number, ChainAgent>();
  private logs: RegistryLog[] = [];
  private forks = 0;
  private forkedFrom = Number.POSITIVE_INFINITY;

  async getBlockNumber() {
    return this.head;
  }

  async getBlockHash(blockNumber: number) {
    if (blockNumber > this.head) return null;
    const fork = blockNumber >= this.forkedFrom ? `f${this.forks}` : '';
    return `0x${blockNumber.toString(16)}${fork}`;
  }

  async getLogs(fromBlock: number, toBlock: number) {
    return this.logs.filter((log) => log.blockNumber >= fromBlock && log.blockNumber <= toBlock);
  }

  async readAgents(ids: number[]) {
    return new Map(ids.map((id) => [id, this.agents.get(id) ?? null]));
  }

  register(id: number, blockNumber: number, overrides: Partial<ChainAgent> = {}) {
    this.agents.set(id, {
      id,
      name: `Agent ${id}`,
      description: `Description ${id}`,
      endpoint: `https://agent-${id}.example.com`,
      capabilities: ['chat'],
      owner: '0x00000000000000000000000000000000000000A1',
      signer: null,
      isActive: true,
      createdAt: new Date(1_700_000_000_000 + id * 1000),
      ...overrides,
    });
    this.emit('registered', id, blockNumber);
  }

  update(id: number, blockNumber: number, changes: Partial<ChainAgent>) {
    const agent = this.agents.get(id);
    if (!agent) throw new Error(`Agent ${id} does not exist`);
    this.agents.set(id, { ...agent, ...changes });
    const type =
      changes.isActive === false ? 'deactivated' : 'signer' in changes ? 'signer_updated' : 'updated';
    this.emit(type, id, blockNumber);
  }

  reorgFrom(blockNumber: number, droppedAgentIds: number[] = []) {
    this.forks += 1;
    this.forkedFrom = Math.min(this.forkedFrom, blockNumber);
    this.logs = this.logs.filter((log) => log.blockNumber < blockNumber);
    for (const id of droppedAgentIds) this.agents.delete(id);
  }

  private emit(type: AgentEventType, agentId: number, blockNumber: number) {
    const logIndex = this.logs.filter((log) => log.blockNumber === blockNumber).length;
    this.logs.push({
      type,
      agentId,
      blockNumber,
      blockHash: `0x${blockNumber.toString(16)}`,
      transactionHash: `0xtx${blockNumber}-${logIndex}`,
      logIndex,
    });
  }
}
