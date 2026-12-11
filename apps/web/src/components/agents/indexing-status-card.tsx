'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useIndexerStatus } from '@/hooks/use-agents'

interface IndexingStatusCardProps {
  blockNumber?: number
  transactionHash?: `0x${string}`
}

export function IndexingStatusCard({ blockNumber, transactionHash }: IndexingStatusCardProps) {
  const { data: indexer } = useIndexerStatus(true)
  const indexedBlock = indexer?.lastIndexedBlock ?? null
  const blocksToGo =
    blockNumber !== undefined && indexedBlock !== null ? Math.max(0, blockNumber - indexedBlock) : null

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle>Waiting for the indexer</CardTitle>
        <CardDescription>
          This agent is confirmed on-chain. Its history, reliability stats and console unlock once the indexer has
          processed its block, usually within a minute.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-3 gap-4 text-sm">
          <Stat label="Registered in block">
            {blockNumber === undefined ? (
              'On-chain'
            ) : transactionHash ? (
              <a
                href={`https://sepolia.etherscan.io/tx/${transactionHash}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                {blockNumber}
              </a>
            ) : (
              blockNumber
            )}
          </Stat>
          <Stat label="Indexer at block">{indexedBlock ?? '...'}</Stat>
          <Stat label="Blocks to go">{blocksToGo ?? '...'}</Stat>
        </dl>
      </CardContent>
    </Card>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-base">{children}</dd>
    </div>
  )
}
