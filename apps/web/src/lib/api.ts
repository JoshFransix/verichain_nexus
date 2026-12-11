import type { AgentDetailDto, AgentDto, AgentStatusFilter, Page } from '@verichain-nexus/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333/api'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { signal })
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`)
  return res.json() as Promise<T>
}

export interface AgentFilters {
  q?: string
  owner?: string
  status?: AgentStatusFilter
}

export function fetchAgents(filters: AgentFilters, cursor: string | undefined, signal?: AbortSignal) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.owner) params.set('owner', filters.owner)
  if (filters.status) params.set('status', filters.status)
  if (cursor) params.set('cursor', cursor)
  return getJson<Page<AgentDto>>(`/agents?${params}`, signal)
}

export function fetchAgent(id: number, signal?: AbortSignal) {
  return getJson<AgentDetailDto>(`/agents/${id}`, signal)
}
