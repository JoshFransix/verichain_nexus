'use client'

import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Card, CardHeader } from '@/components/ui/card'
import { useAgentStats } from '@/hooks/use-agents'
import { cn, formatMs, formatNumber, formatPercent } from '@/lib/utils'

export function AgentStats({ agentId }: { agentId: number }) {
  const { data: stats, isError } = useAgentStats(agentId)

  return (
    <Card className="overflow-hidden">
      <CardHeader title="Reliability" description={`Gateway calls in the last ${stats?.windowHours ?? 24} hours`} />
      {isError ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Stats are unavailable right now.</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px bg-border/70 sm:grid-cols-3 lg:grid-cols-5">
            <Tile label="Calls">{stats && formatNumber(stats.total)}</Tile>
            <Tile label="Success rate" meter={stats?.successRate}>
              {stats && formatPercent(stats.successRate)}
            </Tile>
            <Tile label="Verified" meter={stats?.verifiedRate}>
              {stats && formatPercent(stats.verifiedRate)}
            </Tile>
            <Tile label="p50 latency">{stats && formatMs(stats.p50LatencyMs)}</Tile>
            <Tile label="p95 latency">{stats && formatMs(stats.p95LatencyMs)}</Tile>
          </dl>
          {stats?.total === 0 && (
            <p className="border-t px-5 py-3 text-xs text-muted-foreground">
              No calls in this window yet. Send a prompt from the console to record the first one.
            </p>
          )}
        </>
      )}
    </Card>
  )
}

function Tile({ label, meter, children }: { label: string; meter?: number | null; children: ReactNode }) {
  return (
    <div className="bg-[hsl(var(--glass))] px-5 py-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-xl tabular-nums">
        {children ?? <span className="inline-block h-6 w-14 animate-pulse rounded bg-muted align-middle" />}
      </dd>
      {meter !== undefined && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          {meter !== null && (
            <motion.div
              className={cn('h-full rounded-full', meter >= 0.95 ? 'bg-success' : meter >= 0.8 ? 'bg-warning' : 'bg-destructive')}
              initial={{ width: 0 }}
              animate={{ width: `${Math.round(meter * 100)}%` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
        </div>
      )}
    </div>
  )
}
