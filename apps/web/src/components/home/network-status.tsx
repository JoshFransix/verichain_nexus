'use client'

import type { ReactNode } from 'react'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Card, CardHeader } from '@/components/ui/card'
import { CountUp } from '@/components/ui/motion'
import { useHealth } from '@/hooks/use-agents'
import { explorer } from '@/lib/explorer'
import { cn } from '@/lib/utils'

export function NetworkStatus() {
  const { data, isError, isPending } = useHealth()

  const [tone, label]: [BadgeTone, string] = isError
    ? ['danger', 'Unreachable']
    : isPending
      ? ['neutral', 'Checking']
      : data.status === 'ok'
        ? ['success', 'Operational']
        : ['warning', 'Degraded']

  const indexer = data?.indexer
  const lag = indexer?.lag ?? null

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Network status"
        description="API, database and indexer, polled every 15 seconds"
        action={
          <Badge tone={tone} dot>
            {label}
          </Badge>
        }
      />
      <dl className="grid grid-cols-2 text-sm [&>div:nth-child(-n+2)]:border-b [&>div:nth-child(odd)]:border-r [&>div]:border-border/70">
        <Metric label="Database">
          {data ? <span className={data.database === 'up' ? 'text-success' : 'text-destructive'}>{data.database}</span> : null}
        </Metric>
        <Metric label="Indexer lag">
          {lag === null ? null : (
            <span className={cn(lag > 10 && 'text-warning')}>
              <CountUp value={lag} /> {lag === 1 ? 'block' : 'blocks'}
            </span>
          )}
        </Metric>
        <Metric label="Last indexed block">
          {indexer?.lastIndexedBlock != null ? (
            <a href={explorer.block(indexer.lastIndexedBlock)} target="_blank" rel="noreferrer" className="hover:underline">
              <CountUp value={indexer.lastIndexedBlock} />
            </a>
          ) : null}
        </Metric>
        <Metric label="Chain head">{indexer?.chainHead != null ? <CountUp value={indexer.chainHead} /> : null}</Metric>
      </dl>
      {isError && (
        <p className="border-t px-5 py-3 text-xs text-muted-foreground">
          The API did not respond. The registry itself is still readable on-chain.
        </p>
      )}
    </Card>
  )
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-lg tabular-nums">
        {children ?? <span className="text-muted-foreground">--</span>}
      </dd>
    </div>
  )
}
