import type { AgentEventType } from '@verichain-nexus/types';

export interface RegistryLog {
  type: AgentEventType;
  agentId: number;
  blockNumber: number;
  blockHash: string;
  transactionHash: string;
  logIndex: number;
}

export interface ChainAgent {
  id: number;
  name: string;
  description: string;
  endpoint: string;
  capabilities: string[];
  owner: string;
  signer: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface RegistryChain {
  getBlockNumber(): Promise<number>;
  getBlockHash(blockNumber: number): Promise<string | null>;
  getLogs(fromBlock: number, toBlock: number): Promise<RegistryLog[]>;
  readAgents(ids: number[], blockNumber: number): Promise<Map<number, ChainAgent | null>>;
}

export const REGISTRY_CHAIN = Symbol('REGISTRY_CHAIN');
