export type Address = `0x${string}`;

export interface Agent {
  id: bigint;
  name: string;
  description: string;
  endpoint: string;
  capabilities: readonly string[];
  owner: Address;
  isActive: boolean;
  createdAt: bigint;
}

export interface AgentInput {
  name: string;
  description: string;
  endpoint: string;
  capabilities: string[];
}

export interface AgentDto {
  id: number;
  name: string;
  description: string;
  endpoint: string;
  capabilities: string[];
  owner: Address;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AgentEventType = 'registered' | 'updated' | 'deactivated';

export interface AgentEventDto {
  type: AgentEventType;
  blockNumber: number;
  transactionHash: `0x${string}`;
  logIndex: number;
}

export interface AgentDetailDto extends AgentDto {
  events: AgentEventDto[];
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export type AgentStatusFilter = 'active' | 'inactive' | 'all';

export interface IndexerStatusDto {
  lastIndexedBlock: number | null;
  chainHead: number | null;
  lag: number | null;
}

export interface HealthDto {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  indexer: IndexerStatusDto;
}
