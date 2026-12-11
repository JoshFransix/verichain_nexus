'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { useAccount } from 'wagmi'
import { AgentBrowser, StatusMessage } from '@/components/agents/agent-browser'
import { WalletConnect } from '@/components/layout/wallet-connect'
import { Button } from '@/components/ui/button'

export default function MyAgentsPage() {
  const { address, isConnected } = useAccount()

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

      <AgentBrowser
        owner={address}
        status="all"
        emptyState={
          <StatusMessage
            title="You have no agents yet"
            body="Agents you register appear here once the indexer picks them up."
          />
        }
      />
    </div>
  )
}
