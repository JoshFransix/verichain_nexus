'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { Address } from 'viem'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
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
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })
  const [confirming, setConfirming] = useState(false)

  const isOwner = !!address && address.toLowerCase() === owner.toLowerCase()

  useEffect(() => {
    if (!isSuccess) return
    toast.success('Agent deactivated', { description: 'The page updates once the indexer reaches the block.' })
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['agent', agentId] })
      queryClient.invalidateQueries({ queryKey: ['agents'] })
    }
    refresh()
    const timer = setInterval(refresh, INDEXER_POLL_MS)
    return () => clearInterval(timer)
  }, [isSuccess, agentId, queryClient])

  if (!isOwner || !isActive) return null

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

  const busy = isPending || isConfirming || isSuccess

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
              isLoading={busy}
              onClick={() => submit().catch((err: Error) => toast.error(err.message))}
            >
              {isConfirming ? 'Confirming' : isSuccess ? 'Waiting for indexer' : 'Confirm deactivation'}
            </Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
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
