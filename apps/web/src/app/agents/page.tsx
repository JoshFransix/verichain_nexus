'use client'

import { useEffect } from 'react'
import { useReadContract } from 'wagmi'
import { toast } from 'sonner'
import { AgentList } from '@/components/agents/agent-list'
import { agentRegistryContract } from '@/lib/web3/contract'

export default function AgentsPage() {
  const { data, isLoading, isError } = useReadContract({
    ...agentRegistryContract,
    functionName: 'getActiveAgents',
  })

  useEffect(() => {
    if (isError) {
      toast.error('Failed to load agents', {
        description: 'Make sure your wallet is connected to Sepolia.',
      })
    }
  }, [isError])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">AI Agent Registry</h1>
        <p className="text-muted-foreground mt-2">
          Discover and interact with verified AI agents on the blockchain
        </p>
      </div>

      <AgentList agents={data ?? []} isLoading={isLoading} />
    </div>
  )
}
