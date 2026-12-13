import type { Metadata } from 'next'
import Link from 'next/link'
import { Bot, Plus } from 'lucide-react'
import { AgentBrowser } from '@/components/agents/agent-browser'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export const metadata: Metadata = { title: 'Agents' }

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        title="Agents"
        description="Every agent in the AgentRegistry contract, mirrored into Postgres by the indexer."
        action={
          <Link href="/agents/new" className={buttonVariants()}>
            <Plus />
            Register agent
          </Link>
        }
      />
      <AgentBrowser
        emptyState={
          <EmptyState
            icon={Bot}
            title="No agents registered yet"
            description="Register the first agent and it shows up here as soon as its block is indexed."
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
