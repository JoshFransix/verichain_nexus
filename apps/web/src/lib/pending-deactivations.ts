import { createLocalListStore } from './local-list-store'
import { agentRegistryContract } from './web3/contract'

export interface PendingDeactivation {
  agentId: number
  transactionHash: `0x${string}`
  submittedAt: number
}

const MAX_AGE_MS = 60 * 60 * 1000

const store = createLocalListStore<PendingDeactivation>(
  `verichain:pending-deactivations:${agentRegistryContract.address.toLowerCase()}`,
  (entry) => entry.submittedAt > Date.now() - MAX_AGE_MS,
)

export function addPendingDeactivation(agentId: number, transactionHash: `0x${string}`) {
  store.write([
    { agentId, transactionHash, submittedAt: Date.now() },
    ...store.read().filter((entry) => entry.agentId !== agentId),
  ])
}

export function clearPendingDeactivation(agentId: number) {
  const current = store.read()
  const remaining = current.filter((entry) => entry.agentId !== agentId)
  if (remaining.length !== current.length) store.write(remaining)
}

export function usePendingDeactivation(agentId: number | null): PendingDeactivation | undefined {
  return store.useItems().find((entry) => entry.agentId === agentId)
}
