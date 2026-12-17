import type { AgentDto } from '@verichain-nexus/types'
import { createLocalListStore } from './local-list-store'
import { agentRegistryContract } from './web3/contract'

export interface PendingAgent extends AgentDto {
  blockNumber: number
  transactionHash: `0x${string}`
}

const MAX_AGE_MS = 24 * 60 * 60 * 1000

const store = createLocalListStore<PendingAgent>(
  `verichain:pending-agents:${agentRegistryContract.address.toLowerCase()}`,
  (agent) => Date.parse(agent.createdAt) > Date.now() - MAX_AGE_MS,
)

export function addPendingAgent(agent: PendingAgent) {
  store.write([agent, ...store.read().filter((existing) => existing.id !== agent.id)])
}

export function clearPendingAgents(ids: number[]) {
  const current = store.read()
  const remaining = current.filter((agent) => !ids.includes(agent.id))
  if (remaining.length !== current.length) store.write(remaining)
}

export const usePendingAgents = store.useItems
