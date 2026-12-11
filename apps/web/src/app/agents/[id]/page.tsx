'use client'

import { useParams } from 'next/navigation'
import type { AgentEventDto } from '@verichain-nexus/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { truncateAddress } from '@/lib/utils'
import { ExternalLink } from 'lucide-react'
import { useAgent } from '@/hooks/use-agents'
import { isNotFound } from '@/lib/api'
import { AgentConsole } from '@/components/agents/agent-console'
import { AgentSignerCard } from '@/components/agents/agent-signer-card'
import { AgentStats } from '@/components/agents/agent-stats'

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

  if (isLoading) {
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

  if (!agent) {
    const description =
      agentId === null
        ? 'That is not a valid agent id.'
        : isNotFound(error)
          ? 'If you just registered this agent, it will appear here once the indexer reaches its block.'
          : 'The registry API could not be reached.'
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold">Agent Not Found</h1>
        <p className="text-muted-foreground mt-2">{description}</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold">{agent.name}</h1>
            <div className={`h-3 w-3 rounded-full ${agent.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
          </div>
          <p className="text-muted-foreground">{agent.description}</p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.open(agent.endpoint, '_blank')}
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          View Endpoint
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Owner</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-sm">{truncateAddress(agent.owner, 8)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={agent.isActive ? 'default' : 'secondary'}>
              {agent.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Agent ID</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-sm">#{agent.id.toString()}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Capabilities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {agent.capabilities.map((capability) => (
              <Badge key={capability} variant="outline">
                {capability}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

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