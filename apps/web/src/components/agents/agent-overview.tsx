import { ExternalLink, Loader2 } from 'lucide-react'
import type { AgentDto } from '@verichain-nexus/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { truncateAddress } from '@/lib/utils'

interface AgentOverviewProps {
  agent: AgentDto
  indexing?: boolean
}

export function AgentOverview({ agent, indexing = false }: AgentOverviewProps) {
  return (
    <>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold">{agent.name}</h1>
            {indexing ? (
              <IndexingBadge />
            ) : (
              <div className={`h-3 w-3 rounded-full ${agent.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
            )}
          </div>
          <p className="text-muted-foreground">{agent.description}</p>
        </div>

        <Button variant="ghost" size="sm" onClick={() => window.open(agent.endpoint, '_blank')}>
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
            <p className="font-mono text-sm">#{agent.id}</p>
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
    </>
  )
}

export function IndexingBadge() {
  return (
    <Badge variant="outline" className="gap-1.5 border-amber-500/40 text-amber-400">
      <Loader2 className="h-3 w-3 animate-spin" />
      Indexing
    </Badge>
  )
}
