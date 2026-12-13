import type { AgentEventDto } from '@verichain-nexus/types'
import { Card, CardHeader } from '@/components/ui/card'
import { explorer } from '@/lib/explorer'
import { cn, formatNumber, truncateAddress } from '@/lib/utils'

const EVENTS: Record<AgentEventDto['type'], { label: string; dot: string }> = {
  registered: { label: 'Registered', dot: 'bg-success' },
  updated: { label: 'Updated', dot: 'bg-primary' },
  signer_updated: { label: 'Signer changed', dot: 'bg-warning' },
  deactivated: { label: 'Deactivated', dot: 'bg-destructive' },
}

export function AgentHistory({ events }: { events: AgentEventDto[] }) {
  return (
    <Card>
      <CardHeader title="On-chain history" description={`${events.length} ${events.length === 1 ? 'event' : 'events'}, oldest first`} />
      <ol className="px-5 py-4">
        {events.map((event, i) => {
          const meta = EVENTS[event.type]
          return (
            <li key={`${event.transactionHash}-${event.logIndex}`} className="relative flex gap-3 pb-4 last:pb-0">
              {i < events.length - 1 && <span className="absolute left-[3.5px] top-3 h-full w-px bg-border" aria-hidden />}
              <span className={cn('relative mt-1.5 h-2 w-2 shrink-0 rounded-full ring-4 ring-card', meta.dot)} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{meta.label}</p>
                <p className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-xs text-muted-foreground">
                  <a href={explorer.block(event.blockNumber)} target="_blank" rel="noreferrer" className="hover:text-foreground">
                    block {formatNumber(event.blockNumber)}
                  </a>
                  <a href={explorer.tx(event.transactionHash)} target="_blank" rel="noreferrer" className="hover:text-foreground">
                    tx {truncateAddress(event.transactionHash, 8)}
                  </a>
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
