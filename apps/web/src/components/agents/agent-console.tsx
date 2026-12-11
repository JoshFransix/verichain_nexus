'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useAccount } from 'wagmi'
import type { InvocationResultDto, InvocationStatus } from '@verichain-nexus/types'
import type { Address } from 'viem'
import { WalletConnect } from '@/components/layout/wallet-connect'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useOnChainSigner } from '@/hooks/use-response-verification'
import { useSession, useSignIn } from '@/hooks/use-session'
import { ApiError, invokeAgent } from '@/lib/api'
import { VerificationBadge } from './verification-badge'

const STATUS_LABELS: Record<InvocationStatus, string> = {
  success: 'Success',
  http_error: 'Agent returned an error',
  timeout: 'Timed out',
  network_error: 'Could not reach the agent',
  response_too_large: 'Response too large',
  blocked_destination: 'Endpoint not allowed',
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

  const invoke = useMutation({
    mutationFn: (text: string) => invokeAgent(agentId, text),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['agent-stats', agentId] }),
  })

  const submit = () => {
    const text = prompt.trim()
    if (text && !invoke.isPending) invoke.mutate(text)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Interact with Agent</CardTitle>
        <CardDescription>
          Prompts go through the VeriChain gateway, which enforces timeouts and rate limits and records latency.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isActive ? (
          <p className="text-sm text-muted-foreground">This agent is inactive and cannot receive prompts.</p>
        ) : !isConnected ? (
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">Connect a wallet to send prompts.</p>
            <WalletConnect />
          </div>
        ) : !session ? (
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Sign a message to prove you own this wallet. It costs no gas.
            </p>
            <Button onClick={() => signIn.mutate()} isLoading={signIn.isPending || isSessionLoading}>
              Sign in with Ethereum
            </Button>
          </div>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <Input
              label="Prompt"
              placeholder="Enter your prompt here..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={invoke.isPending}
              maxLength={4000}
            />
            <Button
              type="submit"
              disabled={!prompt.trim() || invoke.isPending}
              isLoading={invoke.isPending}
              className="flex items-center space-x-2"
            >
              <Send className="h-4 w-4" />
              <span>{invoke.isPending ? 'Sending...' : 'Send'}</span>
            </Button>
          </form>
        )}

        {signIn.error && <p className="text-sm text-destructive">{describeError(signIn.error)}</p>}
        {invoke.error && <p className="text-sm text-destructive">{describeError(invoke.error)}</p>}
        {invoke.data && (
          <InvocationResult
            agentId={agentId}
            prompt={invoke.variables ?? ''}
            result={invoke.data}
            signer={signer}
            isSignerLoading={isSignerLoading}
            onClear={() => invoke.reset()}
          />
        )}
      </CardContent>
    </Card>
  )
}

interface InvocationResultProps {
  agentId: number
  prompt: string
  result: InvocationResultDto
  signer: Address | null
  isSignerLoading: boolean
  onClear: () => void
}

function InvocationResult({ agentId, prompt, result, signer, isSignerLoading, onClear }: InvocationResultProps) {
  const ok = result.status === 'success'
  return (
    <div className="p-4 rounded-md border bg-muted border-border space-y-2">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-3">
          <span className={ok ? 'font-medium' : 'font-medium text-destructive'}>
            {STATUS_LABELS[result.status]}
            {result.httpStatus !== null && ` (HTTP ${result.httpStatus})`}
          </span>
          {ok && (
            <VerificationBadge
              agentId={agentId}
              requestId={result.requestId}
              prompt={prompt}
              response={result.output ?? ''}
              signature={result.signature}
              signer={signer}
              isSignerLoading={isSignerLoading}
            />
          )}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>{result.latencyMs} ms</span>
          <button type="button" onClick={onClear} className="hover:text-foreground transition-colors">
            Clear
          </button>
        </div>
      </div>
      <p className="text-sm whitespace-pre-wrap font-mono break-words">{ok ? result.output : result.error}</p>
      <p className="text-xs text-muted-foreground font-mono">request {result.requestId}</p>
    </div>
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
