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
  signer: Address | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AgentEventType = 'registered' | 'updated' | 'deactivated' | 'signer_updated';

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

export type InvocationStatus =
  | 'success'
  | 'http_error'
  | 'timeout'
  | 'network_error'
  | 'response_too_large'
  | 'blocked_destination';

export type VerificationStatus = 'verified' | 'invalid' | 'missing' | 'no_signer';

export interface InvocationResultDto {
  requestId: string;
  status: InvocationStatus;
  httpStatus: number | null;
  latencyMs: number;
  output: string | null;
  error: string | null;
  signature: `0x${string}` | null;
  verification: VerificationStatus | null;
}

export interface AgentStatsDto {
  windowHours: number;
  total: number;
  successRate: number | null;
  verifiedRate: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
}

export interface SessionDto {
  address: Address;
  expiresAt: string;
}
