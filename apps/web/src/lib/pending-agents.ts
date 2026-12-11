import { useSyncExternalStore } from 'react'
import type { AgentDto } from '@verichain-nexus/types'
import { agentRegistryContract } from './web3/contract'

export interface PendingAgent extends AgentDto {
  blockNumber: number
  transactionHash: `0x${string}`
}

const STORAGE_KEY = `verichain:pending-agents:${agentRegistryContract.address.toLowerCase()}`
const CHANGE_EVENT = 'verichain:pending-agents'
const MAX_AGE_MS = 24 * 60 * 60 * 1000
const EMPTY: PendingAgent[] = []

let cachedRaw: string | null = null
let cachedAgents: PendingAgent[] = EMPTY

function read(): PendingAgent[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === cachedRaw) return cachedAgents
  cachedRaw = raw
  try {
    const parsed: PendingAgent[] = raw ? JSON.parse(raw) : []
    const cutoff = Date.now() - MAX_AGE_MS
    cachedAgents = parsed.filter((agent) => Date.parse(agent.createdAt) > cutoff)
  } catch {
    cachedAgents = EMPTY
  }
  return cachedAgents
}

function write(agents: PendingAgent[]) {
  if (agents.length === 0) localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(agents))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function addPendingAgent(agent: PendingAgent) {
  write([agent, ...read().filter((existing) => existing.id !== agent.id)])
}

export function clearPendingAgents(ids: number[]) {
  const current = read()
  const remaining = current.filter((agent) => !ids.includes(agent.id))
  if (remaining.length !== current.length) write(remaining)
}

export function usePendingAgents(): PendingAgent[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}
