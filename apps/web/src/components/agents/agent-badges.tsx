import { Loader2, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface AgentStatusBadgeProps {
  isActive: boolean
  indexing?: boolean
  deactivating?: boolean
}

export function AgentStatusBadge({ isActive, indexing = false, deactivating = false }: AgentStatusBadgeProps) {
  if (indexing || (deactivating && isActive)) {
    return (
      <Badge tone="warning">
        <Loader2 className="animate-spin" aria-hidden />
        {indexing ? 'Indexing' : 'Deactivating'}
      </Badge>
    )
  }
  return (
    <Badge tone={isActive ? 'success' : 'neutral'} dot>
      {isActive ? 'Active' : 'Inactive'}
    </Badge>
  )
}

export function SignerIndicator({ signer, className }: { signer: string | null; className?: string }) {
  return signer ? (
    <span className={cn('inline-flex items-center gap-1 text-xs', className)} title={`Responses signed by ${signer}`}>
      <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
      Signed
    </span>
  ) : (
    <span className={cn('text-xs text-muted-foreground', className)}>Unsigned</span>
  )
}

export function CapabilityList({ capabilities, max }: { capabilities: readonly string[]; max?: number }) {
  const shown = max === undefined ? capabilities : capabilities.slice(0, max)
  const hidden = capabilities.length - shown.length
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Capabilities">
      {shown.map((capability) => (
        <li key={capability} className="rounded border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          {capability}
        </li>
      ))}
      {hidden > 0 && (
        <li className="px-1 py-0.5 text-[11px] text-muted-foreground" title={capabilities.slice(shown.length).join(', ')}>
          +{hidden}
        </li>
      )}
    </ul>
  )
}
