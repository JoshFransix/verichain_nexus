'use client'

import { ShieldAlert, ShieldCheck, ShieldOff, ShieldQuestion } from 'lucide-react'
import type { Address, Hex } from 'viem'
import { useResponseVerification } from '@/hooks/use-response-verification'
import { cn, truncateAddress } from '@/lib/utils'

interface VerificationBadgeProps {
  agentId: number
  requestId: string
  prompt: string
  response: string
  signature: Hex | null
  signer: Address | null
  isSignerLoading: boolean
}

export function VerificationBadge({ signature, signer, isSignerLoading, ...rest }: VerificationBadgeProps) {
  const { data: valid, isPending } = useResponseVerification(
    signature && signer ? { ...rest, signature, signer } : null,
  )

  if (isSignerLoading || (signature && signer && isPending)) {
    return <Pill tone="muted" icon={ShieldQuestion} label="Verifying..." />
  }
  if (!signer) {
    return <Pill tone="muted" icon={ShieldOff} label="Not verifiable" title="This agent has no signer registered on-chain." />
  }
  if (!signature) {
    return (
      <Pill tone="warning" icon={ShieldAlert} label="Unsigned" title="The agent has a registered signer but did not sign this response." />
    )
  }
  if (!valid) {
    return (
      <Pill tone="danger" icon={ShieldAlert} label="Signature invalid" title="The signature does not match the on-chain signer." />
    )
  }
  return (
    <Pill
      tone="success"
      icon={ShieldCheck}
      label="Verified"
      title={`Signed by ${truncateAddress(signer, 8)}. Checked in your browser against the signer registered on-chain.`}
    />
  )
}

const tones = {
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  muted: 'border-border bg-muted text-muted-foreground',
}

function Pill({
  tone,
  icon: Icon,
  label,
  title,
}: {
  tone: keyof typeof tones
  icon: typeof ShieldCheck
  label: string
  title?: string
}) {
  return (
    <span
      title={title}
      className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', tones[tone])}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {label}
    </span>
  )
}
