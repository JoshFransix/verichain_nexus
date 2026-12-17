'use client'

import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/card'
import { useIndexerStatus } from '@/hooks/use-agents'
import { explorer } from '@/lib/explorer'
import { formatNumber } from '@/lib/utils'

interface IndexingStatusCardProps {
  blockNumber?: number
  transactionHash?: `0x${string}`
}

export function IndexingStatusCard({ blockNumber, transactionHash }: IndexingStatusCardProps) {
  const { data: indexer } = useIndexerStatus(true)
  const indexedBlock = indexer?.lastIndexedBlock ?? null
  const blocksToGo = blockNumber !== undefined && indexedBlock !== null ? Math.max(0, blockNumber - indexedBlock) : null

  return (
    <Card className="overflow-hidden border-dashed">
      <CardHeader
        title="Waiting for the indexer"
        description="This agent is confirmed on-chain. History, stats and the console unlock once its block is indexed, usually within a minute."
        action={<Loader2 className="h-4 w-4 animate-spin text-warning" aria-label="Indexing" />}
      />
      <dl className="grid grid-cols-3 gap-px bg-border/70">
        <Metric label="Registered in block">
          {blockNumber === undefined ? (
            'on-chain'
          ) : transactionHash ? (
            <a href={explorer.tx(transactionHash)} target="_blank" rel="noreferrer" className="hover:underline">
              {formatNumber(blockNumber)}
            </a>
          ) : (
            formatNumber(blockNumber)
          )}
        </Metric>
        <Metric label="Indexer at block">{indexedBlock === null ? '...' : formatNumber(indexedBlock)}</Metric>
        <Metric label="Blocks to go">{blocksToGo ?? '...'}</Metric>
      </dl>
    </Card>
  )
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-[hsl(var(--glass))] px-5 py-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-base tabular-nums">{children}</dd>
    </div>
  )
}
