'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isAddress, zeroAddress, type Address } from 'viem'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { agentRegistryContract } from '@/lib/web3/contract'

interface AgentSignerCardProps {
  agentId: number
  owner: Address
  signer: Address | null
  isActive: boolean
}

export function AgentSignerCard({ agentId, owner, signer, isActive }: AgentSignerCardProps) {
  const queryClient = useQueryClient()
  const { address, chainId } = useAccount()
  const { switchChainAsync } = useSwitchChain()
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })
  const [value, setValue] = useState('')

  const isOwner = !!address && address.toLowerCase() === owner.toLowerCase()
  const next = value.trim()
  const isValid = next === '' || isAddress(next)

  useEffect(() => {
    if (!isSuccess) return
    toast.success('Signer updated', { description: 'The page updates once the indexer reaches the block.' })
    queryClient.invalidateQueries({ queryKey: ['readContract'] })
  }, [isSuccess, queryClient])

  if (!isOwner || !isActive) return null

  const submit = async () => {
    reset()
    if (chainId !== sepolia.id) await switchChainAsync({ chainId: sepolia.id })
    writeContract({
      ...agentRegistryContract,
      functionName: 'setAgentSigner',
      chainId: sepolia.id,
      args: [BigInt(agentId), next ? (next as Address) : zeroAddress],
    })
  }

  return (
    <Card>
      <CardHeader title="Response signer" description="You own this agent. Changing the signer is an on-chain transaction." />
      <form
        className="space-y-3 p-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (isValid) submit().catch((err: Error) => toast.error(err.message))
        }}
      >
        <Input
          label={signer ? 'Rotate signer' : 'Set signer'}
          placeholder="0x... (leave empty to revoke)"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={isValid ? undefined : 'Not a valid address'}
          hint={signer && !next ? 'Submitting an empty value revokes the current signer.' : undefined}
          spellCheck={false}
          className="font-mono"
        />
        <Button
          type="submit"
          variant={next || !signer ? 'secondary' : 'destructive'}
          size="sm"
          className="w-full"
          disabled={!isValid || (!next && !signer)}
          isLoading={isPending || isConfirming}
        >
          {isConfirming ? 'Confirming' : next ? 'Update signer' : 'Revoke signer'}
        </Button>
        {error && <p className="text-xs text-destructive">{error.message.split('\n')[0]}</p>}
      </form>
    </Card>
  )
}
