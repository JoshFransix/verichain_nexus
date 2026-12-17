'use client'

import { motion } from 'motion/react'
import { Check, Loader2, ShieldAlert, ShieldCheck, ShieldOff, ShieldQuestion, X } from 'lucide-react'
import type { Address, Hex } from 'viem'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { useResponseVerification } from '@/hooks/use-response-verification'
import { cn, truncateAddress } from '@/lib/utils'

interface VerificationProps {
  agentId: number
  requestId: string
  prompt: string
  response: string
  signature: Hex | null
  signer: Address | null
  isSignerLoading: boolean
}

type VerificationState = 'checking' | 'no-signer' | 'unsigned' | 'invalid' | 'verified'

function useVerificationState({ signature, signer, isSignerLoading, ...rest }: VerificationProps): VerificationState {
  const { data: valid, isPending } = useResponseVerification(signature && signer ? { ...rest, signature, signer } : null)
  if (isSignerLoading || (signature && signer && isPending)) return 'checking'
  if (!signer) return 'no-signer'
  if (!signature) return 'unsigned'
  return valid ? 'verified' : 'invalid'
}

export function VerificationBadge(props: VerificationProps) {
  const state = useVerificationState(props)

  switch (state) {
    case 'checking':
      return <Pill tone="neutral" icon={ShieldQuestion} label="Verifying" />
    case 'no-signer':
      return <Pill tone="neutral" icon={ShieldOff} label="Not verifiable" title="This agent has no signer registered on-chain." />
    case 'unsigned':
      return <Pill tone="warning" icon={ShieldAlert} label="Unsigned" title="The agent has a registered signer but did not sign this response." />
    case 'invalid':
      return <Pill tone="danger" icon={ShieldAlert} label="Signature invalid" title="The signature does not match the on-chain signer." />
    case 'verified':
      return (
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.75 }}
          className="relative inline-flex"
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full bg-success/40"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.8 }}
          />
          <Pill
            tone="success"
            icon={ShieldCheck}
            label="Verified"
            title={`Signed by ${truncateAddress(props.signer ?? '', 8)}. Checked in your browser against the signer registered on-chain.`}
          />
        </motion.span>
      )
  }
}

export function VerificationTrace(props: VerificationProps) {
  const state = useVerificationState(props)
  if (state === 'no-signer' || state === 'unsigned') return null

  const failed = state === 'invalid'
  const steps = [
    { label: 'EIP-712 signature', detail: truncateAddress(props.signature ?? '', 6) },
    { label: 'On-chain signer', detail: truncateAddress(props.signer ?? '', 4) },
    { label: failed ? 'Mismatch' : 'Match', detail: failed ? 'rejected' : 'verified in browser' },
  ]

  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[11px]" aria-label="Verification steps">
      {steps.map((step, i) => {
        const last = i === steps.length - 1
        const done = state !== 'checking'
        return (
          <motion.li
            key={step.label}
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.25, duration: 0.3 }}
          >
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded-full border',
                !done && 'border-border text-muted-foreground',
                done && (last && failed ? 'border-destructive/50 bg-destructive/15 text-destructive' : 'border-success/50 bg-success/15 text-success'),
              )}
            >
              {!done ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden />
              ) : last && failed ? (
                <X className="h-2.5 w-2.5" aria-hidden />
              ) : (
                <Check className="h-2.5 w-2.5" aria-hidden />
              )}
            </span>
            <span className="text-foreground/80">{step.label}</span>
            <span className="text-muted-foreground">{step.detail}</span>
            {!last && (
              <motion.span
                aria-hidden
                className="h-px w-6 origin-left bg-gradient-to-r from-success/60 to-border"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3 + i * 0.25, duration: 0.25 }}
              />
            )}
          </motion.li>
        )
      })}
    </ol>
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
