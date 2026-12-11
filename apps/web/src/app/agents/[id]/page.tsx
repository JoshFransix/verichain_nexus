'use client'

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import type { AgentEventDto } from '@verichain-nexus/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAgent } from '@/hooks/use-agents'
import { useOnChainAgent } from '@/hooks/use-on-chain-agent'
import { isNotFound } from '@/lib/api'
import { clearPendingAgents, usePendingAgents } from '@/lib/pending-agents'
import { AgentConsole } from '@/components/agents/agent-console'
import { AgentOverview } from '@/components/agents/agent-overview'
import { AgentSignerCard } from '@/components/agents/agent-signer-card'
import { AgentStats } from '@/components/agents/agent-stats'
import { IndexingStatusCard } from '@/components/agents/indexing-status-card'

const EVENT_LABELS: Record<AgentEventDto['type'], string> = {
  registered: 'Registered',
  updated: 'Updated',
  deactivated: 'Deactivated',
  signer_updated: 'Signer changed',
}

function parseAgentId(raw: unknown): number | null {
  return typeof raw === 'string' && /^\d{1,15}$/.test(raw) ? Number(raw) : null
}

export default function AgentDetailPage() {
  const params = useParams()
  const agentId = parseAgentId(params.id)
  const { data: agent, isLoading, error } = useAgent(agentId)
  const notIndexed = isNotFound(error)
  const pending = usePendingAgents().find((candidate) => candidate.id === agentId)
  const onChain = useOnChainAgent(agentId, notIndexed && !pending)

  useEffect(() => {
    if (agent) clearPendingAgents([agent.id])
  }, [agent])

  if (isLoading || (notIndexed && !pending && onChain.isLoading)) {
    return <DetailSkeleton />
  }

  if (!agent) {
    const placeholder = notIndexed ? (pending ?? onChain.data) : undefined
    if (placeholder) {
      return (
        <div className="max-w-4xl mx-auto space-y-6">
          <AgentOverview agent={placeholder} indexing />
          <IndexingStatusCard blockNumber={pending?.blockNumber} transactionHash={pending?.transactionHash} />
        </div>
      )
    }

    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold">Agent Not Found</h1>
        <p className="text-muted-foreground mt-2">
          {agentId === null
            ? 'That is not a valid agent id.'
            : notIndexed
              ? 'No agent with this id exists in the registry.'
              : 'The registry API could not be reached.'}
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <AgentOverview agent={agent} />

      <Card>
        <CardHeader>
          <CardTitle>On-chain History</CardTitle>
          <CardDescription>Registry events for this agent, oldest first</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2">
            {agent.events.map((event) => (
              <li
                key={`${event.transactionHash}-${event.logIndex}`}
                className="flex items-center justify-between text-sm"
              >
                <span className="font-medium">{EVENT_LABELS[event.type]}</span>
                <a
                  href={`https://sepolia.etherscan.io/tx/${event.transactionHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-muted-foreground hover:text-foreground"
                >
                  block {event.blockNumber}
                </a>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <AgentSignerCard agentId={agent.id} owner={agent.owner} signer={agent.signer} isActive={agent.isActive} />

      <AgentStats agentId={agent.id} />

      <AgentConsole agentId={agent.id} isActive={agent.isActive} />
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
      <div className="space-y-3">
        <div className="h-8 bg-muted rounded w-1/3" />
        <div className="h-4 bg-muted rounded w-2/3" />
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="border border-border rounded-lg p-6 space-y-3">
            <div className="h-3 bg-muted rounded w-1/2" />
            <div className="h-4 bg-muted rounded w-3/4" />
          </div>
        ))}
      </div>
    </div>
  )
}
