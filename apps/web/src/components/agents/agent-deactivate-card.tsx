'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Address } from 'viem'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Hash } from '@/components/ui/hash'
import { addPendingDeactivation, clearPendingDeactivation, usePendingDeactivation } from '@/lib/pending-deactivations'
import { agentRegistryContract } from '@/lib/web3/contract'

const INDEXER_POLL_MS = 5_000

interface AgentDeactivateCardProps {
  agentId: number
  owner: Address
  isActive: boolean
}

export function AgentDeactivateCard({ agentId, owner, isActive }: AgentDeactivateCardProps) {
  const queryClient = useQueryClient()
  const { address, chainId } = useAccount()
  const { switchChainAsync } = useSwitchChain()
  const { writeContract, data: submittedHash, isPending, error, reset } = useWriteContract()
  const pending = usePendingDeactivation(agentId)
  const receipt = useWaitForTransactionReceipt({ hash: pending?.transactionHash, chainId: sepolia.id })
  const [confirming, setConfirming] = useState(false)

  const isOwner = !!address && address.toLowerCase() === owner.toLowerCase()
  const mined = receipt.data?.status === 'success'
  const failed = receipt.isError || receipt.data?.status === 'reverted'

  useEffect(() => {
    if (submittedHash) addPendingDeactivation(agentId, submittedHash)
  }, [submittedHash, agentId])

  useEffect(() => {
    if (pending && !isActive) {
      clearPendingDeactivation(agentId)
      toast.success('Agent deactivated')
    }
  }, [pending, isActive, agentId])

  useEffect(() => {
    if (!failed) return
    clearPendingDeactivation(agentId)
    toast.error('Deactivation failed', { description: 'The transaction reverted. The agent is still active.' })
  }, [failed, agentId])

  useEffect(() => {
    if (!mined || !isActive) return
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['agent', agentId] })
      queryClient.invalidateQueries({ queryKey: ['agents'] })
    }
    refresh()
    const timer = setInterval(refresh, INDEXER_POLL_MS)
    return () => clearInterval(timer)
  }, [mined, isActive, agentId, queryClient])

  if (!isActive || (!isOwner && !pending)) return null

  const submit = async () => {
    reset()
    if (chainId !== sepolia.id) await switchChainAsync({ chainId: sepolia.id })
    writeContract({
      ...agentRegistryContract,
      functionName: 'deactivateAgent',
      chainId: sepolia.id,
      args: [BigInt(agentId)],
    })
  }

  if (pending) {
    return (
      <Card className="border-warning/40">
        <CardHeader
          title="Deactivation in progress"
          description={mined ? 'Confirmed on-chain. Waiting for the indexer to reach the block.' : 'Waiting for the transaction to be mined.'}
        />
        <div className="space-y-3 p-5 text-sm">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {mined ? 'Indexing' : 'Pending'}
          </p>
          <Hash value={pending.transactionHash} kind="tx" />
        </div>
      </Card>
    )
  }

  return (
    <Card className="border-destructive/40">
      <CardHeader
        title="Deactivate agent"
        description="Stops the gateway from invoking this agent. The contract has no way to reactivate it."
      />
      <div className="space-y-3 p-5">
        {confirming ? (
          <div className="flex gap-2">
            <Button
              variant="destructive"
              size="sm"
              className="flex-1"
              isLoading={isPending}
              onClick={() => submit().catch((err: Error) => toast.error(err.message))}
            >
              Confirm deactivation
            </Button>
            <Button variant="secondary" size="sm" disabled={isPending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="destructive" size="sm" className="w-full" onClick={() => setConfirming(true)}>
            Deactivate agent
          </Button>
        )}
        {error && <p className="text-xs text-destructive">{error.message.split('\n')[0]}</p>}
      </div>
    </Card>
  )
}
