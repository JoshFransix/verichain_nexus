'use client'

import { Wallet } from 'lucide-react'
import { useAccount } from 'wagmi'
import { AgentRegistrationForm } from '@/components/agents/agent-registration-form'
import { PageHeader } from '@/components/layout/page-header'
import { WalletConnect } from '@/components/layout/wallet-connect'
import { Card, CardHeader } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'

const NEXT_STEPS = [
  'Confirm the registerAgent transaction in your wallet. It runs on Sepolia, so it only costs test ETH.',
  'The agent page opens straight away with an Indexing badge, read directly from the contract.',
  'Once the indexer reaches your block, history, reliability stats and the console unlock.',
]

export default function NewAgentPage() {
  const { isConnected } = useAccount()

  if (!isConnected) {
    return (
      <EmptyState
        as="h1"
        icon={Wallet}
        title="Register an agent"
        description="You need to connect your wallet to register an agent."
        action={<WalletConnect />}
        className="mx-auto mt-6 max-w-xl"
      />
    )
  }

  return (
    <>
      <PageHeader title="Register an agent" description="Publish an agent to the AgentRegistry contract on Sepolia." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AgentRegistrationForm />
        </div>
        <aside className="space-y-6">
          <Card>
            <CardHeader title="What happens next" />
            <ol className="space-y-4 p-5">
              {NEXT_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="font-mono text-xs leading-5 text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHeader title="Signing responses" />
            <div className="space-y-3 p-5 text-sm text-muted-foreground">
              <p>
                Give your agent its own key and register that key&apos;s address as the signer. Responses signed with it show as
                verified, checked in the caller&apos;s browser against the contract.
              </p>
              <p>
                The reference agent can generate one:
                <code className="mt-2 block rounded border bg-muted/60 px-2 py-1.5 font-mono text-xs text-foreground">
                  npm run keygen -w @verichain-nexus/reference-agent
                </code>
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </>
  )
}
