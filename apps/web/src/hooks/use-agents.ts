import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { fetchAgent, fetchAgentStats, fetchAgents, isNotFound, type AgentFilters } from '@/lib/api'

const NOT_INDEXED_POLL_MS = 5000

export function useAgents(filters: AgentFilters) {
  return useInfiniteQuery({
    queryKey: ['agents', filters],
    queryFn: ({ pageParam, signal }) => fetchAgents(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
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
