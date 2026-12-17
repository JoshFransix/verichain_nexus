'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { SearchX, ServerCrash } from 'lucide-react'
import { AgentConsole } from '@/components/agents/agent-console'
import { AgentDeactivateCard } from '@/components/agents/agent-deactivate-card'
import { AgentHistory } from '@/components/agents/agent-history'
import { AgentDetails, AgentHeader } from '@/components/agents/agent-overview'
import { AgentSignerCard } from '@/components/agents/agent-signer-card'
import { AgentStats } from '@/components/agents/agent-stats'
import { IndexingStatusCard } from '@/components/agents/indexing-status-card'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { useAgent } from '@/hooks/use-agents'
import { useOnChainAgent } from '@/hooks/use-on-chain-agent'
import { isNotFound } from '@/lib/api'
import { clearPendingAgents, usePendingAgents } from '@/lib/pending-agents'
import { usePendingDeactivation } from '@/lib/pending-deactivations'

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
  const deactivation = usePendingDeactivation(agentId)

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
        <>
          <AgentHeader agent={placeholder} indexing registrationTx={pending?.transactionHash} />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <IndexingStatusCard blockNumber={pending?.blockNumber} transactionHash={pending?.transactionHash} />
            </div>
            <AgentDetails agent={placeholder} />
          </div>
        </>
      )
    }

    const unreachable = agentId !== null && !notIndexed
    return (
      <EmptyState
        as="h1"
        icon={unreachable ? ServerCrash : SearchX}
        title={unreachable ? 'Registry unavailable' : 'Agent not found'}
        description={
          agentId === null
            ? 'That is not a valid agent id.'
            : unreachable
              ? 'The registry API could not be reached. Try again shortly.'
              : 'No agent with this id exists in the registry.'
        }
        action={
          <Link href="/agents" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Back to agents
          </Link>
        }
        className="mx-auto mt-6 max-w-xl"
      />
    )
  }

  return (
    <>
      <AgentHeader
        agent={agent}
        deactivating={!!deactivation}
        registrationTx={agent.events.find((event) => event.type === 'registered')?.transactionHash}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <AgentStats agentId={agent.id} />
          <AgentConsole agentId={agent.id} isActive={agent.isActive} />
        </div>
        <aside className="min-w-0 space-y-6">
          <AgentDetails agent={agent} />
          <AgentSignerCard agentId={agent.id} owner={agent.owner} signer={agent.signer} isActive={agent.isActive} />
          <AgentDeactivateCard agentId={agent.id} owner={agent.owner} isActive={agent.isActive} />
          <AgentHistory events={agent.events} />
        </aside>
      </div>
    </>
  )
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse" aria-busy aria-label="Loading agent">
      <div className="mb-6 space-y-3 border-b pb-6">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-7 w-1/3 rounded bg-muted" />
        <div className="h-4 w-2/3 rounded bg-muted" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="h-32 rounded-lg border bg-card" />
          <div className="h-56 rounded-lg border bg-card" />
        </div>
        <div className="h-80 rounded-lg border bg-card" />
      </div>
    </div>
  )
}
