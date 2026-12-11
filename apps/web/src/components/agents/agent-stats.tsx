'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAgentStats } from '@/hooks/use-agents'

export function AgentStats({ agentId }: { agentId: number }) {
  const { data: stats, isError } = useAgentStats(agentId)

  const tiles = [
    { label: 'Calls', value: stats ? String(stats.total) : null },
    {
      label: 'Success rate',
      value: stats ? (stats.successRate === null ? 'n/a' : `${Math.round(stats.successRate * 100)}%`) : null,
    },
    {
      label: 'Verified',
      value: stats ? (stats.verifiedRate === null ? 'n/a' : `${Math.round(stats.verifiedRate * 100)}%`) : null,
    },
    { label: 'p50 latency', value: stats ? formatMs(stats.p50LatencyMs) : null },
    { label: 'p95 latency', value: stats ? formatMs(stats.p95LatencyMs) : null },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reliability</CardTitle>
        <CardDescription>Gateway calls in the last {stats?.windowHours ?? 24} hours</CardDescription>
      </CardHeader>
      <CardContent>
        {isError ? (
          <p className="text-sm text-muted-foreground">Stats are unavailable right now.</p>
        ) : (
          <dl className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {tiles.map((tile) => (
              <div key={tile.label}>
                <dt className="text-xs text-muted-foreground">{tile.label}</dt>
                <dd className="text-xl font-semibold tabular-nums">
                  {tile.value ?? <span className="inline-block h-6 w-12 bg-muted rounded animate-pulse" />}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}

function formatMs(value: number | null) {
  return value === null ? 'n/a' : `${value} ms`
}
