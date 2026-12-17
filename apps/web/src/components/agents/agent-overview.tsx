import Link from 'next/link'
import type { ReactNode } from 'react'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import type { AgentDto } from '@verichain-nexus/types'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { CopyButton, Hash } from '@/components/ui/hash'
import { explorer } from '@/lib/explorer'
import { formatDateTime, formatRelativeTime, safeHttpUrl } from '@/lib/utils'
import { AgentStatusBadge, CapabilityList } from './agent-badges'

interface AgentHeaderProps {
  agent: AgentDto
  indexing?: boolean
  deactivating?: boolean
  registrationTx?: string
}

export function AgentHeader({ agent, indexing = false, deactivating = false, registrationTx }: AgentHeaderProps) {
  const endpoint = safeHttpUrl(agent.endpoint)

  return (
    <div className="mb-8 border-b border-border/70 pb-6">
      <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/agents" className="hover:text-foreground">
          Agents
        </Link>
        <span aria-hidden>/</span>
        <span className="font-mono text-foreground">#{agent.id}</span>
      </nav>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-tight">{agent.name}</h1>
            <AgentStatusBadge isActive={agent.isActive} indexing={indexing} deactivating={deactivating} />
            {agent.signer && (
              <Badge tone="primary">
                <ShieldCheck aria-hidden />
                Signs responses
              </Badge>
            )}
          </div>
          <p className="max-w-3xl text-sm text-muted-foreground">{agent.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {endpoint && (
            <a href={endpoint} target="_blank" rel="noreferrer nofollow" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              <ExternalLink />
              Endpoint
            </a>
          )}
          {registrationTx && (
            <a href={explorer.tx(registrationTx)} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              <ExternalLink />
              Etherscan
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export function AgentDetails({ agent }: { agent: AgentDto }) {
  const endpoint = safeHttpUrl(agent.endpoint)

  return (
    <Card>
      <CardHeader title="Details" />
      <dl className="divide-y divide-border/70 text-sm">
        <Row label="Agent ID">
          <span className="font-mono">#{agent.id}</span>
        </Row>
        <Row label="Owner">
          <Hash value={agent.owner} kind="address" />
        </Row>
        <Row label="Signer">
          {agent.signer ? <Hash value={agent.signer} kind="address" /> : <span className="text-muted-foreground">None registered</span>}
        </Row>
        <Row label="Endpoint">
          <span className="flex min-w-0 items-start gap-1">
            {endpoint ? (
              <a href={endpoint} target="_blank" rel="noreferrer nofollow" className="break-all font-mono text-[13px] hover:underline">
                {agent.endpoint}
              </a>
            ) : (
              <span className="break-all font-mono text-[13px]">{agent.endpoint}</span>
            )}
            <CopyButton value={agent.endpoint} className="mt-0.5" />
          </span>
        </Row>
        <Row label="Capabilities">
          <CapabilityList capabilities={agent.capabilities} />
        </Row>
        <Row label="Registered">
          <span title={formatDateTime(agent.createdAt)}>{formatRelativeTime(agent.createdAt)}</span>
        </Row>
        {agent.updatedAt !== agent.createdAt && (
          <Row label="Updated">
            <span title={formatDateTime(agent.updatedAt)}>{formatRelativeTime(agent.updatedAt)}</span>
          </Row>
        )}
      </dl>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3 px-5 py-3">
      <dt className="pt-px text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}
