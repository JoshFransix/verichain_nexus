'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CornerDownLeft, TerminalSquare } from 'lucide-react'
import { motion } from 'motion/react'
import { useAccount } from 'wagmi'
import type { InvocationResultDto, InvocationStatus } from '@verichain-nexus/types'
import type { Address } from 'viem'
import { WalletConnect } from '@/components/layout/wallet-connect'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { CopyButton } from '@/components/ui/hash'
import { Textarea } from '@/components/ui/input'
import { useOnChainSigner } from '@/hooks/use-response-verification'
import { useSession, useSignIn } from '@/hooks/use-session'
import { ApiError, invokeAgent } from '@/lib/api'
import { formatMs, truncateAddress } from '@/lib/utils'
import { VerificationBadge, VerificationTrace } from './verification-badge'

const STATUS_LABELS: Record<InvocationStatus, string> = {
  success: 'Success',
  http_error: 'Agent returned an error',
  timeout: 'Timed out',
  network_error: 'Could not reach the agent',
  response_too_large: 'Response too large',
  blocked_destination: 'Endpoint not allowed',
}

const MAX_ENTRIES = 20

interface Entry {
  prompt: string
  result: InvocationResultDto
}

interface AgentConsoleProps {
  agentId: number
  isActive: boolean
}

export function AgentConsole({ agentId, isActive }: AgentConsoleProps) {
  const queryClient = useQueryClient()
  const { isConnected } = useAccount()
  const { session, isPending: isSessionLoading } = useSession()
  const signIn = useSignIn()
  const { signer, isPending: isSignerLoading } = useOnChainSigner(agentId)
  const [prompt, setPrompt] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])

  const invoke = useMutation({
    mutationFn: (text: string) => invokeAgent(agentId, text),
    onSuccess: (result, text) => {
      setEntries((prev) => [{ prompt: text, result }, ...prev].slice(0, MAX_ENTRIES))
      setPrompt('')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['agent-stats', agentId] }),
  })

  const submit = () => {
    const text = prompt.trim()
    if (text && !invoke.isPending) invoke.mutate(text)
  }

  return (
    <Card>
      <CardHeader
        title="Console"
        description="Prompts go through the gateway. Signed responses are verified in your browser."
        action={
          session && (
            <Badge tone="neutral" className="font-mono" title={session.address}>
              {truncateAddress(session.address, 5)}
            </Badge>
          )
        }
      />
      <div className="space-y-4 p-5">
        {!isActive ? (
          <Notice>This agent is inactive and cannot receive prompts.</Notice>
        ) : !isConnected ? (
          <Notice action={<WalletConnect compact />}>Connect a wallet to send prompts.</Notice>
        ) : !session ? (
          <Notice
            action={
              <Button size="sm" onClick={() => signIn.mutate()} isLoading={signIn.isPending || isSessionLoading}>
                Sign in with Ethereum
              </Button>
            }
          >
            Sign a message to prove you own this wallet. It costs no gas.
          </Notice>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <Textarea
              label="Prompt"
              placeholder="Ask the agent something"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  submit()
                }
              }}
              disabled={invoke.isPending}
              maxLength={4000}
            />
            <div className="mt-2 flex items-center justify-between gap-4">
              <span className="text-xs text-muted-foreground">
                <kbd className="rounded border px-1 font-mono text-[10px]">Ctrl</kbd> +{' '}
                <kbd className="rounded border px-1 font-mono text-[10px]">Enter</kbd> to send
              </span>
              <Button type="submit" size="sm" disabled={!prompt.trim()} isLoading={invoke.isPending}>
                {!invoke.isPending && <CornerDownLeft />}
                {invoke.isPending ? 'Sending' : 'Send'}
              </Button>
            </div>
          </form>
        )}

        {signIn.error && <p className="text-sm text-destructive">{describeError(signIn.error)}</p>}
        {invoke.error && <p className="text-sm text-destructive">{describeError(invoke.error)}</p>}

        {entries.length > 0 ? (
          <ol className="space-y-3">
            {entries.map((entry) => (
              <InvocationResult
                key={entry.result.requestId}
                agentId={agentId}
                entry={entry}
                signer={signer}
                isSignerLoading={isSignerLoading}
              />
            ))}
          </ol>
        ) : (
          isActive &&
          session && (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border/80 px-4 py-6 text-sm text-muted-foreground">
              <TerminalSquare className="h-4 w-4" aria-hidden />
              Responses from this session appear here.
            </div>
          )
        )}
      </div>
    </Card>
  )
}

function Notice({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/70 bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{children}</p>
      {action}
    </div>
  )
}

interface InvocationResultProps {
  agentId: number
  entry: Entry
  signer: Address | null
  isSignerLoading: boolean
}

function InvocationResult({ agentId, entry: { prompt, result }, signer, isSignerLoading }: InvocationResultProps) {
  const ok = result.status === 'success'
  const body = (ok ? result.output : result.error) ?? ''
  const verification = {
    agentId,
    requestId: result.requestId,
    prompt,
    response: result.output ?? '',
    signature: result.signature,
    signer,
    isSignerLoading,
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="overflow-hidden rounded-lg border border-border/70 bg-background/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={ok ? 'success' : 'danger'} dot>
            {STATUS_LABELS[result.status]}
            {result.httpStatus !== null && ` ${result.httpStatus}`}
          </Badge>
          {ok && <VerificationBadge {...verification} />}
        </div>
        <span className="font-mono text-xs text-muted-foreground">{formatMs(result.latencyMs)}</span>
      </div>
      <div className="space-y-2 px-3 py-3 font-mono text-[13px]">
        <p className="whitespace-pre-wrap break-words text-muted-foreground">
          <span className="select-none text-primary">&gt; </span>
          {prompt}
        </p>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.12, duration: 0.3 }}
          className={ok ? 'whitespace-pre-wrap break-words' : 'whitespace-pre-wrap break-words text-destructive'}
        >
          {body}
        </motion.p>
      </div>
      {ok && (
        <div className="border-t border-border/70 px-3 py-2">
          <VerificationTrace {...verification} />
        </div>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
        <span className="truncate">request {result.requestId}</span>
        {ok && body && <CopyButton value={body} />}
      </div>
    </motion.li>
  )
}

function describeError(error: Error) {
  if (error instanceof ApiError) {
    if (error.status === 429 && error.retryAfterSeconds) {
      return `Rate limit reached. Try again in ${error.retryAfterSeconds}s.`
    }
    return error.message
  }
  if (/user rejected/i.test(error.message)) return 'Signature request was rejected in the wallet.'
  return error.message
}
