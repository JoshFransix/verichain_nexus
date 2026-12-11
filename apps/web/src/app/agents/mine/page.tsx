'use client'

import { useAccount, useReadContract } from 'wagmi'
import { AgentList } from '@/components/agents/agent-list'
import { Button } from '@/components/ui/button'
import { agentRegistryContract } from '@/lib/web3/contract'
import { WalletConnect } from '@/components/layout/wallet-connect'
import Link from 'next/link'
import { Plus } from 'lucide-react'

export default function MyAgentsPage() {
  const { address, isConnected } = useAccount()

  const { data, isLoading } = useReadContract({
    ...agentRegistryContract,
    functionName: 'getAgentsByOwner',
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const agents = data ?? []

  if (!isConnected || !address) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <h1 className="text-2xl font-bold">My Agents</h1>
        <p className="text-muted-foreground">Connect your wallet to view your registered agents.</p>
        <WalletConnect />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Agents</h1>
          <p className="text-muted-foreground mt-1">Agents registered by your wallet</p>
        </div>
        <Link href="/agents/new">
          <Button className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Register Agent</span>
          </Button>
        </Link>
      </div>

      <AgentList agents={agents} isLoading={isLoading} />
    </div>
  )
}
