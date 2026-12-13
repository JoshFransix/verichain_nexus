import Link from 'next/link'
import type { AgentDto } from '@verichain-nexus/types'
import { cn, formatRelativeTime, truncateAddress } from '@/lib/utils'
import { AgentStatusBadge, CapabilityList, SignerIndicator } from './agent-badges'

interface AgentCardProps {
  agent: AgentDto
  indexing?: boolean
}

export function AgentCard({ agent, indexing = false }: AgentCardProps) {
  return (
    <Link
      href={`/agents/${agent.id}`}
      className={cn(
        'group flex flex-col rounded-lg border bg-card p-4 transition-colors hover:border-foreground/20 hover:bg-accent/40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        indexing && 'border-dashed',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-muted-foreground">#{agent.id}</span>
        <AgentStatusBadge isActive={agent.isActive} indexing={indexing} />
      </div>
      <h3 className="mt-3 font-medium group-hover:underline group-hover:underline-offset-4">{agent.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{agent.description}</p>
      <div className="mt-3">
        <CapabilityList capabilities={agent.capabilities} max={3} />
      </div>
      <div className="flex-1" />
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
        <span className="font-mono" title={agent.owner}>
          {truncateAddress(agent.owner, 5)}
        </span>
        <SignerIndicator signer={agent.signer} className="text-foreground" />
        <span>{formatRelativeTime(agent.createdAt)}</span>
      </div>
    </Link>
  )
}

export function AgentGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy aria-label="Loading agents">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse space-y-3 rounded-lg border bg-card p-4">
          <div className="h-3 w-10 rounded bg-muted" />
          <div className="h-4 w-1/2 rounded bg-muted" />
          <div className="h-3 rounded bg-muted" />
          <div className="h-3 w-2/3 rounded bg-muted" />
        </div>
      ))}
    </div>
  )
}
