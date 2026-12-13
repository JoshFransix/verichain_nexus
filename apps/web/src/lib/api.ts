import type {
  AgentDetailDto,
  AgentDto,
  AgentStatsDto,
  AgentStatusFilter,
  HealthDto,
  InvocationResultDto,
  Page,
  SessionDto,
} from '@verichain-nexus/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message)
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: init.body ? { 'content-type': 'application/json', ...init.headers } : init.headers,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const message = typeof body?.message === 'string' ? body.message : `Request failed with ${res.status}`
    const retryAfter = Number(res.headers.get('retry-after'))
    throw new ApiError(res.status, message, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export interface AgentFilters {
  q?: string
  owner?: string
  status?: AgentStatusFilter
  limit?: number
}

export function fetchAgents(filters: AgentFilters, cursor: string | undefined, signal?: AbortSignal) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.owner) params.set('owner', filters.owner)
  if (filters.status) params.set('status', filters.status)
  if (filters.limit) params.set('limit', String(filters.limit))
  if (cursor) params.set('cursor', cursor)
  return request<Page<AgentDto>>(`/agents?${params}`, { signal })
}

export function fetchAgent(id: number, signal?: AbortSignal) {
  return request<AgentDetailDto>(`/agents/${id}`, { signal })
}

export function fetchAgentStats(id: number, signal?: AbortSignal) {
  return request<AgentStatsDto>(`/agents/${id}/stats`, { signal })
}

export function fetchHealth(signal?: AbortSignal) {
  return request<HealthDto>('/health', { signal })
}

export function invokeAgent(id: number, prompt: string) {
  return request<InvocationResultDto>(`/agents/${id}/invoke`, {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  })
}

export async function fetchSession(signal?: AbortSignal): Promise<SessionDto | null> {
  try {
    return await request<SessionDto>('/auth/session', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export function fetchNonce() {
  return request<{ nonce: string }>('/auth/nonce')
}

export function verifySignIn(message: string, signature: string) {
  return request<SessionDto>('/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ message, signature }),
  })
}

export function signOut() {
  return request<void>('/auth/logout', { method: 'POST' })
}
