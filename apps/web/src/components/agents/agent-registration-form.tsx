'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { isAddress, parseEventLogs, zeroAddress } from 'viem'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseCapabilities } from '@/lib/utils'
import { agentRegistryContract } from '@/lib/web3/contract'
import { addPendingAgent } from '@/lib/pending-agents'
import type { AgentInput } from '@verichain-nexus/types'

function describeWriteError(error: Error): string {
  if (/user rejected/i.test(error.message)) return 'Transaction rejected in wallet.'
  const reason = error.message.match(/following reason:\s*\n([^\n]+)/)
  if (reason) return reason[1].trim()
  return error.message.split('\n').find((line) => line.trim()) ?? error.message
}

export function AgentRegistrationForm() {
  const router = useRouter()
  const [formData, setFormData] = useState<AgentInput>({
    name: '',
    description: '',
    endpoint: '',
    capabilities: [],
  })
  const [capabilitiesInput, setCapabilitiesInput] = useState('')
  const [signerInput, setSignerInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submitted = useRef<AgentInput & { signer: `0x${string}` | null }>(null)

  const { writeContract, data: hash, isPending, reset } = useWriteContract()
  const { isLoading: isConfirming, data: receipt } = useWaitForTransactionReceipt({ hash })
  const { chainId } = useAccount()
  const { switchChain, isPending: isSwitching } = useSwitchChain()
  const isWrongNetwork = chainId !== sepolia.id

  useEffect(() => {
    if (!receipt) return
    const [registered] = parseEventLogs({
      abi: agentRegistryContract.abi,
      eventName: 'AgentRegistered',
      logs: receipt.logs,
    })
    if (!registered) {
      router.push('/agents/mine')
      return
    }

    const id = Number(registered.args.id)
    const now = new Date().toISOString()
    if (submitted.current) {
      addPendingAgent({
        ...submitted.current,
        id,
        owner: registered.args.owner,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        blockNumber: Number(receipt.blockNumber),
        transactionHash: receipt.transactionHash,
      })
    }
    toast.success('Agent registered', { description: 'It is live on-chain and being indexed now.' })
    router.push(`/agents/${id}`)
  }, [receipt, router])

  const submitToContract = () => {
    const capabilities = parseCapabilities(capabilitiesInput)
    const signer = signerInput.trim() ? (signerInput.trim() as `0x${string}`) : null
    submitted.current = { ...formData, capabilities, signer }
    writeContract(
      {
        ...agentRegistryContract,
        functionName: 'registerAgent',
        chainId: sepolia.id,
        args: [
          formData.name,
          formData.description,
          formData.endpoint,
          capabilities,
          signer ?? zeroAddress,
        ],
      },
      {
        onSuccess: (txHash) => {
          toast.info('Transaction submitted', { description: txHash, duration: 8000 })
        },
        onError: (error) => toast.error(describeWriteError(error)),
      },
    )
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) newErrors.name = 'Name is required'
    if (!formData.description.trim()) newErrors.description = 'Description is required'
    if (!capabilitiesInput.trim()) newErrors.capabilities = 'At least one capability is required'

    if (!formData.endpoint.trim()) {
      newErrors.endpoint = 'Endpoint is required'
    } else {
      try {
        new URL(formData.endpoint)
      } catch {
        newErrors.endpoint = 'Please enter a valid URL'
      }
    }

    const signer = signerInput.trim()
    if (signer && (!isAddress(signer) || signer.toLowerCase() === zeroAddress)) {
      newErrors.signer = 'Enter a valid address, or leave it empty'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    reset()

    if (!validateForm()) return

    if (isWrongNetwork) {
      toast.warning('Switching to Sepolia testnet...')
      switchChain(
        { chainId: sepolia.id },
        {
          onSuccess: submitToContract,
          onError: () => toast.error('Network switch was cancelled.'),
        },
      )
      return
    }

    submitToContract()
  }

  const buttonLabel = isSwitching
    ? 'Switching Network...'
    : isPending
    ? 'Check Wallet...'
    : isConfirming
    ? 'Confirming on-chain...'
    : isWrongNetwork
    ? 'Switch to Sepolia'
    : 'Register Agent'

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Register New Agent</CardTitle>
        <CardDescription>
          Submit your AI agent to the VeriChain registry
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Agent Name"
            placeholder="My AI Assistant"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            error={errors.name}
          />
          
          <div className="space-y-1">
            <label htmlFor="agent-description" className="text-sm font-medium text-foreground">
              Description
            </label>
            <textarea
              id="agent-description"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe what your agent does..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description}</p>
            )}
          </div>
          
          <Input
            label="Endpoint URL"
            placeholder="https://api.myagent.com"
            value={formData.endpoint}
            onChange={(e) => setFormData(prev => ({ ...prev, endpoint: e.target.value }))}
            error={errors.endpoint}
          />
          
          <Input
            label="Capabilities"
            placeholder="text-generation, image-analysis, code-review"
            value={capabilitiesInput}
            onChange={(e) => setCapabilitiesInput(e.target.value)}
            error={errors.capabilities}
          />
          <p className="text-xs text-muted-foreground">
            Separate multiple capabilities with commas
          </p>

          <Input
            label="Response signer (optional)"
            placeholder="0x..."
            value={signerInput}
            onChange={(e) => setSignerInput(e.target.value)}
            error={errors.signer}
            spellCheck={false}
          />
          <p className="text-xs text-muted-foreground">
            Address of the key your agent signs responses with. Use a dedicated key, not your owner wallet.
            Signed responses show as verified.
          </p>
          
          <Button
            type="submit"
            className="w-full"
            isLoading={isPending || isConfirming || isSwitching}
            disabled={isPending || isConfirming || isSwitching}
          >
            {buttonLabel}
          </Button>

        </form>
      </CardContent>
    </Card>
  )
}