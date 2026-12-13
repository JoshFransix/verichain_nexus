'use client'

import Link from 'next/link'
import { Bot, Plus, Wallet } from 'lucide-react'
import { useAccount } from 'wagmi'
import { AgentBrowser } from '@/components/agents/agent-browser'
import { PageHeader } from '@/components/layout/page-header'
import { WalletConnect } from '@/components/layout/wallet-connect'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Hash } from '@/components/ui/hash'

export default function MyAgentsPage() {
  const { address, isConnected } = useAccount()

  if (!isConnected || !address) {
    return (
      <EmptyState
        as="h1"
        icon={Wallet}
        title="My agents"
        description="Connect your wallet to view your registered agents."
        action={<WalletConnect />}
        className="mx-auto mt-6 max-w-xl"
      />
    )
  }

  return (
    <>
      <PageHeader
        title="My agents"
        description={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            Agents owned by <Hash value={address} kind="address" className="text-foreground" />
          </span>
        }
        action={
          <Link href="/agents/new" className={buttonVariants()}>
            <Plus />
            Register agent
          </Link>
        }
      />
      <AgentBrowser
        owner={address}
        defaultStatus="all"
        emptyState={
          <EmptyState
            icon={Bot}
            title="You have no agents yet"
            description="Agents you register appear here once the indexer picks them up."
            action={
              <Link href="/agents/new" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                Register agent
              </Link>
            }
          />
        }
      />
    </>
  )
}
