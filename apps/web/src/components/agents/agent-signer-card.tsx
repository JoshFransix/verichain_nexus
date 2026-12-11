'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isAddress, zeroAddress, type Address } from 'viem'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
      <CardHeader>
        <CardTitle>Response signing</CardTitle>
        <CardDescription>
          Responses signed by this key are verified in your browser against the registry.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-mono text-sm break-all">
          {signer ?? <span className="text-muted-foreground font-sans">No signer registered</span>}
        </p>

        {isOwner && isActive && (
          <form
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              if (isValid) submit().catch((err: Error) => toast.error(err.message))
            }}
          >
            <div className="flex-1">
              <Input
                label={signer ? 'Rotate signer' : 'Set signer'}
                placeholder="0x... (leave empty to revoke)"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                error={isValid ? undefined : 'Not a valid address'}
                spellCheck={false}
              />
            </div>
            <Button type="submit" variant="secondary" disabled={!isValid} isLoading={isPending || isConfirming}>
              {next ? 'Update signer' : 'Revoke signer'}
            </Button>
          </form>
        )}

        {error && <p className="text-sm text-destructive">{error.message.split('\n')[0]}</p>}
      </CardContent>
    </Card>
  )
}
