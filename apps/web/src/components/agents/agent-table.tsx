'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { AgentDto } from '@verichain-nexus/types'
import { formatDateTime, formatRelativeTime, truncateAddress } from '@/lib/utils'
import { AgentStatusBadge, CapabilityList, SignerIndicator } from './agent-badges'

export interface AgentRow {
  agent: AgentDto
  indexing: boolean
}

export function AgentTable({ rows }: { rows: AgentRow[] }) {
  const router = useRouter()

  return (
    <div className="glass overflow-x-auto rounded-lg border border-border/70">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/70 text-left text-xs text-muted-foreground">
            <th scope="col" className="w-16 px-4 py-2.5 font-medium">ID</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Agent</th>
            <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">Capabilities</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Owner</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Signer</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">Registered</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map(({ agent, indexing }) => {
            const href = `/agents/${agent.id}`
            return (
              <tr
                key={`${indexing ? 'pending' : 'agent'}-${agent.id}`}
                onClick={() => router.push(href)}
                className="group cursor-pointer transition-colors hover:bg-primary/5"
              >
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{agent.id}</td>
                <td className="max-w-[320px] px-4 py-3">
                  <Link
                    href={href}
                    onClick={(e) => e.stopPropagation()}
                    className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {agent.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">{agent.description}</p>
                </td>
                <td className="hidden px-4 py-3 lg:table-cell">
                  <CapabilityList capabilities={agent.capabilities} max={2} />
                </td>
                <td className="px-4 py-3 font-mono text-xs" title={agent.owner}>
                  {truncateAddress(agent.owner, 5)}
                </td>
                <td className="px-4 py-3">
                  <SignerIndicator signer={agent.signer} />
                </td>
                <td className="px-4 py-3">
                  <AgentStatusBadge isActive={agent.isActive} indexing={indexing} />
                </td>
                <td
                  className="whitespace-nowrap px-4 py-3 text-right text-xs text-muted-foreground"
                  title={formatDateTime(agent.createdAt)}
                >
                  {formatRelativeTime(agent.createdAt)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function AgentTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="glass rounded-lg border border-border/70" aria-busy aria-label="Loading agents">
      <div className="h-10 border-b" />
      <div className="divide-y">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex animate-pulse items-center gap-6 px-4 py-4">
            <div className="h-3 w-8 rounded bg-muted" />
            <div className="h-3 flex-1 rounded bg-muted" />
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-3 w-16 rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  )
}
