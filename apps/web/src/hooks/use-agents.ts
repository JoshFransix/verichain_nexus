import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { fetchAgent, fetchAgentStats, fetchAgents, fetchHealth, isNotFound, type AgentFilters } from '@/lib/api'

const NOT_INDEXED_POLL_MS = 5000
const HEALTH_POLL_MS = 15_000

export function useAgents(filters: AgentFilters, { awaitingIndexer = false } = {}) {
  return useInfiniteQuery({
    queryKey: ['agents', filters],
    queryFn: ({ pageParam, signal }) => fetchAgents(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    refetchInterval: awaitingIndexer ? NOT_INDEXED_POLL_MS : false,
  })
}

export function useRecentAgents(limit: number) {
  return useQuery({
    queryKey: ['agents', 'recent', limit],
    queryFn: ({ signal }) => fetchAgents({ status: 'all', limit }, undefined, signal),
    select: (page) => page.items,
  })
}

export function useAgent(id: number | null) {
  return useQuery({
    queryKey: ['agent', id],
    queryFn: ({ signal }) => fetchAgent(id as number, signal),
    enabled: id !== null,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
    refetchInterval: (query) => (isNotFound(query.state.error) ? NOT_INDEXED_POLL_MS : false),
  })
}

export function useAgentStats(id: number | null) {
  return useQuery({
    queryKey: ['agent-stats', id],
    queryFn: ({ signal }) => fetchAgentStats(id as number, signal),
    enabled: id !== null,
  })
}

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: HEALTH_POLL_MS,
    retry: 1,
  })
}

export function useIndexerStatus(enabled: boolean) {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => fetchHealth(signal),
    select: (health) => health.indexer,
    enabled,
    refetchInterval: NOT_INDEXED_POLL_MS,
  })
}
