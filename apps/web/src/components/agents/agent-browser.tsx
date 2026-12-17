'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LayoutGrid, Rows3, Search, SearchX, ServerCrash } from 'lucide-react'
import type { AgentStatusFilter } from '@verichain-nexus/types'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Segmented } from '@/components/ui/segmented'
import { useAgents } from '@/hooks/use-agents'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { clearPendingAgents, usePendingAgents } from '@/lib/pending-agents'
import { cn } from '@/lib/utils'
import { AgentCard, AgentGridSkeleton } from './agent-card'
import { AgentTable, AgentTableSkeleton, type AgentRow } from './agent-table'

type View = 'table' | 'grid'

const STATUS_OPTIONS: { value: AgentStatusFilter; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'all', label: 'All' },
]

const VIEW_OPTIONS: { value: View; label: ReactNode; title: string }[] = [
  { value: 'table', label: <Rows3 aria-label="Table" />, title: 'Table view' },
  { value: 'grid', label: <LayoutGrid aria-label="Grid" />, title: 'Grid view' },
]

interface AgentBrowserProps {
  owner?: string
  defaultStatus?: AgentStatusFilter
  emptyState: ReactNode
}

export function AgentBrowser({ owner, defaultStatus = 'active', emptyState }: AgentBrowserProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(defaultStatus)
  const [view, setView] = useState<View>('table')
  const searchRef = useRef<HTMLInputElement>(null)
  const q = useDebouncedValue(search.trim(), 300)

  const pending = usePendingAgents().filter(
    (agent) => !q && status !== 'inactive' && (!owner || agent.owner.toLowerCase() === owner.toLowerCase()),
  )
  const { data, isPending, isError, refetch, isPlaceholderData, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useAgents({ q: q || undefined, owner, status }, { awaitingIndexer: pending.length > 0 })

  const agents = data?.pages.flatMap((page) => page.items) ?? []
  const indexedIds = new Set(agents.map((agent) => agent.id))
  const rows: AgentRow[] = [
    ...pending.filter((agent) => !indexedIds.has(agent.id)).map((agent) => ({ agent, indexing: true })),
    ...agents.map((agent) => ({ agent, indexing: false })),
  ]

  useEffect(() => {
    if (data) clearPendingAgents(data.pages.flatMap((page) => page.items.map((agent) => agent.id)))
  }, [data])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key !== '/' || target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  let content: ReactNode
  if (isError) {
    content = (
      <EmptyState
        icon={ServerCrash}
        title="Could not load agents"
        description="The registry API is unreachable. Try again shortly."
        action={
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  } else if (isPending && rows.length === 0) {
    content = view === 'table' ? <AgentTableSkeleton /> : <AgentGridSkeleton />
  } else if (rows.length === 0) {
    content = q ? (
      <EmptyState icon={SearchX} title="No agents found" description={`Nothing matches "${q}". Try a name, description or capability.`} />
    ) : (
      emptyState
    )
  } else {
    const grid = (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ agent, indexing }) => (
          <AgentCard key={`${indexing ? 'pending' : 'agent'}-${agent.id}`} agent={agent} indexing={indexing} />
        ))}
      </div>
    )
    content = (
      <div className={cn('transition-opacity', isPlaceholderData && 'opacity-60')}>
        {view === 'table' ? (
          <>
            <div className="hidden md:block">
              <AgentTable rows={rows} />
            </div>
            <div className="md:hidden">{grid}</div>
          </>
        ) : (
          grid
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            type="search"
            aria-label="Search agents"
            placeholder="Search by name, description or capability"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass h-9 w-full rounded-md border border-border/70 pl-9 pr-10 text-sm placeholder:text-muted-foreground/70 transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 font-mono text-[10px] text-muted-foreground sm:block">
            /
          </kbd>
        </div>
        <div className="flex items-center gap-2">
          <Segmented label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
          <div className="hidden md:block">
            <Segmented label="Layout" value={view} onChange={setView} options={VIEW_OPTIONS} />
          </div>
        </div>
      </div>

      {content}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button variant="secondary" onClick={() => fetchNextPage()} isLoading={isFetchingNextPage}>
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}
