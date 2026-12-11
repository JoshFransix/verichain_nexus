import type { Metadata } from 'next'
import { AgentBrowser, StatusMessage } from '@/components/agents/agent-browser'

export const metadata: Metadata = { title: 'Agents' }

export default function AgentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">AI Agent Registry</h1>
        <p className="text-muted-foreground mt-2">
          Discover and interact with verified AI agents on the blockchain
        </p>
      </div>

      <AgentBrowser
        emptyState={
          <StatusMessage title="No agents registered yet" body="Be the first to register an AI agent." />
        }
      />
    </div>
  )
}
