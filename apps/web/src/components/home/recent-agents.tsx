'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AgentStatusBadge, CapabilityList } from '@/components/agents/agent-badges'
import { Card, CardHeader } from '@/components/ui/card'
import { useRecentAgents } from '@/hooks/use-agents'
import { formatDateTime, formatRelativeTime } from '@/lib/utils'

const LIMIT = 5

export function RecentAgents() {
  const { data: agents, isPending, isError } = useRecentAgents(LIMIT)

  return (
    <Card>
      <CardHeader
        title="Recently registered"
        description="Newest agents in the indexed registry"
        action={
          <Link href="/agents" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
      {isError ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">Agents are unavailable while the API is unreachable.</p>
      ) : isPending ? (
        <ul className="divide-y" aria-busy aria-label="Loading agents">
          {Array.from({ length: LIMIT }, (_, i) => (
            <li key={i} className="flex animate-pulse items-center gap-4 px-5 py-3.5">
              <div className="h-3 w-8 rounded bg-muted" />
              <div className="h-3 flex-1 rounded bg-muted" />
              <div className="h-3 w-16 rounded bg-muted" />
            </li>
          ))}
        </ul>
      ) : agents.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">
          No agents yet.{' '}
          <Link href="/agents/new" className="text-primary hover:underline">
            Register the first one
          </Link>
          .
        </p>
      ) : (
        <ul className="divide-y divide-border/70">
          {agents.map((agent) => (
            <li key={agent.id}>
              <Link
                href={`/agents/${agent.id}`}
                className="group flex items-center gap-4 px-5 py-3 transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
              >
                <span className="w-10 shrink-0 font-mono text-xs text-muted-foreground">#{agent.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium transition-colors group-hover:text-primary">{agent.name}</span>
                  <span className="mt-1 hidden sm:block">
                    <CapabilityList capabilities={agent.capabilities} max={3} />
                  </span>
                </span>
                <AgentStatusBadge isActive={agent.isActive} />
                <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground sm:block" title={formatDateTime(agent.createdAt)}>
                  {formatRelativeTime(agent.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
