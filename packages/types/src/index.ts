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
