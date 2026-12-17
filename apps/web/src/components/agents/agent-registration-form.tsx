'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { isAddress, parseEventLogs, zeroAddress } from 'viem'
import type { AgentInput } from '@verichain-nexus/types'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { addPendingAgent } from '@/lib/pending-agents'
import { parseCapabilities } from '@/lib/utils'
import { agentRegistryContract } from '@/lib/web3/contract'
import { CapabilityList } from './agent-badges'

function describeWriteError(error: Error): string {
  if (/user rejected/i.test(error.message)) return 'Transaction rejected in wallet.'
  const reason = error.message.match(/following reason:\s*\n([^\n]+)/)
  if (reason) return reason[1].trim()
  return error.message.split('\n').find((line) => line.trim()) ?? error.message
}

export function AgentRegistrationForm() {
  const router = useRouter()
  const [formData, setFormData] = useState<Omit<AgentInput, 'capabilities'>>({
    name: '',
    description: '',
    endpoint: '',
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
  const capabilities = parseCapabilities(capabilitiesInput)
  const isBusy = isPending || isConfirming || isSwitching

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

  const update = (field: keyof typeof formData) => (value: string) => setFormData((prev) => ({ ...prev, [field]: value }))

  const submitToContract = () => {
    const signer = signerInput.trim() ? (signerInput.trim() as `0x${string}`) : null
    submitted.current = { ...formData, capabilities, signer }
    writeContract(
      {
        ...agentRegistryContract,
        functionName: 'registerAgent',
        chainId: sepolia.id,
        args: [formData.name, formData.description, formData.endpoint, capabilities, signer ?? zeroAddress],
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
    if (capabilities.length === 0) newErrors.capabilities = 'At least one capability is required'

    if (!formData.endpoint.trim()) {
      newErrors.endpoint = 'Endpoint is required'
    } else {
      try {
        const url = new URL(formData.endpoint)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') newErrors.endpoint = 'Use an http or https URL'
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
    ? 'Switching network'
    : isPending
      ? 'Confirm in your wallet'
      : isConfirming
        ? 'Waiting for confirmation'
        : isWrongNetwork
          ? 'Switch to Sepolia and register'
          : 'Register agent'

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate>
        {isWrongNetwork && (
          <div className="flex items-start gap-2.5 border-b bg-warning/10 px-5 py-3 text-sm text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Your wallet is on another network. Submitting will ask it to switch to Sepolia first.
          </div>
        )}

        <Section title="Identity" description="How the agent appears in the registry.">
          <Input
            label="Name"
            placeholder="Research assistant"
            value={formData.name}
            onChange={(e) => update('name')(e.target.value)}
            error={errors.name}
          />
          <Textarea
            label="Description"
            placeholder="What the agent does and what it is good at"
            value={formData.description}
            onChange={(e) => update('description')(e.target.value)}
            error={errors.description}
          />
        </Section>

        <Section title="Endpoint" description="Where the gateway sends prompts. It must be publicly reachable.">
          <Input
            label="URL"
            type="url"
            placeholder="https://agent.example.com"
            value={formData.endpoint}
            onChange={(e) => update('endpoint')(e.target.value)}
            error={errors.endpoint}
            spellCheck={false}
            className="font-mono"
          />
          <div className="space-y-2">
            <Input
              label="Capabilities"
              placeholder="summarization, code-review, translation"
              value={capabilitiesInput}
              onChange={(e) => setCapabilitiesInput(e.target.value)}
              error={errors.capabilities}
              hint="Separate with commas. Used for search and filtering."
            />
            {capabilities.length > 0 && <CapabilityList capabilities={capabilities} />}
          </div>
        </Section>

        <Section title="Response signer" description="Optional. Lets callers verify that responses really came from your agent.">
          <Input
            label="Signer address"
            placeholder="0x..."
            value={signerInput}
            onChange={(e) => setSignerInput(e.target.value)}
            error={errors.signer}
            hint="Use a dedicated key, not your owner wallet. You can set or rotate it later."
            spellCheck={false}
            className="font-mono"
          />
        </Section>

        <div className="flex flex-col-reverse gap-3 border-t border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Registration is a transaction from your wallet to the contract.</p>
          <Button type="submit" isLoading={isBusy}>
            {buttonLabel}
          </Button>
        </div>
      </form>
    </Card>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const headingId = useId()
  return (
    <fieldset
      aria-labelledby={headingId}
      className="grid gap-4 border-b border-border/70 px-5 py-5 last-of-type:border-b-0 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8"
    >
      <div>
        <h3 id={headingId} className="text-sm font-medium">
          {title}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  )
}
