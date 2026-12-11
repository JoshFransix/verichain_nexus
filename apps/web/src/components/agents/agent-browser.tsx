'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import type { AgentStatusFilter } from '@verichain-nexus/types'
import { AgentCard } from './agent-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAgents } from '@/hooks/use-agents'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { clearPendingAgents, usePendingAgents } from '@/lib/pending-agents'
import { cn } from '@/lib/utils'

interface AgentBrowserProps {
  owner?: string
  status?: AgentStatusFilter
  emptyState: ReactNode
}

export function AgentBrowser({ owner, status = 'active', emptyState }: AgentBrowserProps) {
  const [search, setSearch] = useState('')
  const q = useDebouncedValue(search.trim(), 300)
  const pending = usePendingAgents().filter(
    (agent) => !q && status !== 'inactive' && (!owner || agent.owner.toLowerCase() === owner.toLowerCase()),
  )
  const { data, isPending, isError, isPlaceholderData, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useAgents({ q: q || undefined, owner, status }, { awaitingIndexer: pending.length > 0 })

  const agents = data?.pages.flatMap((page) => page.items) ?? []
  const indexedIds = new Set(agents.map((agent) => agent.id))
  const stillPending = pending.filter((agent) => !indexedIds.has(agent.id))

  useEffect(() => {
    if (data) clearPendingAgents(data.pages.flatMap((page) => page.items.map((agent) => agent.id)))
  }, [data])

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          aria-label="Search agents"
          placeholder="Search agents by name, description, or capabilities..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isError ? (
        <StatusMessage title="Could not load agents" body="The registry API is unreachable. Try again shortly." />
      ) : isPending && stillPending.length === 0 ? (
        <AgentGridSkeleton />
      ) : agents.length === 0 && stillPending.length === 0 ? (
        q ? <StatusMessage title="No agents found" body="Try adjusting your search terms." /> : emptyState
      ) : (
        <div
          className={cn(
            'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity',
            isPlaceholderData && 'opacity-60',
          )}
        >
          {stillPending.map((agent) => (
            <AgentCard key={`pending-${agent.id}`} agent={agent} indexing />
          ))}
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => fetchNextPage()} isLoading={isFetchingNextPage}>
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}

export function StatusMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="text-center py-12">
      <h3 className="text-lg font-medium text-muted-foreground">{title}</h3>
      <p className="text-muted-foreground mt-1">{body}</p>
    </div>
  )
}

function AgentGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="border border-border rounded-lg p-6 space-y-4 animate-pulse">
          <div className="h-4 bg-muted rounded" />
          <div className="h-3 bg-muted rounded w-2/3" />
          <div className="space-y-2">
            <div className="h-3 bg-muted rounded" />
            <div className="h-3 bg-muted rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}
