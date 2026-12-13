'use client'

import { ShieldAlert, ShieldCheck, ShieldOff, ShieldQuestion } from 'lucide-react'
import type { Address, Hex } from 'viem'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { useResponseVerification } from '@/hooks/use-response-verification'
import { truncateAddress } from '@/lib/utils'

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
  const { data: valid, isPending } = useResponseVerification(signature && signer ? { ...rest, signature, signer } : null)

  if (isSignerLoading || (signature && signer && isPending)) {
    return <Pill tone="neutral" icon={ShieldQuestion} label="Verifying" />
  }
  if (!signer) {
    return <Pill tone="neutral" icon={ShieldOff} label="Not verifiable" title="This agent has no signer registered on-chain." />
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

function Pill({ tone, icon: Icon, label, title }: { tone: BadgeTone; icon: typeof ShieldCheck; label: string; title?: string }) {
  return (
    <Badge tone={tone} title={title}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}
