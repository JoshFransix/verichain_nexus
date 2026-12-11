import { useReadContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { zeroAddress } from 'viem'
import type { AgentDto } from '@verichain-nexus/types'
import { agentRegistryContract } from '@/lib/web3/contract'

export function useOnChainAgent(id: number | null, enabled: boolean) {
  return useReadContract({
    ...agentRegistryContract,
    functionName: 'getAgentById',
    args: [BigInt(id ?? 0)],
    chainId: sepolia.id,
    query: {
      enabled: enabled && id !== null,
      retry: false,
      select: (agent): AgentDto => {
        const createdAt = new Date(Number(agent.createdAt) * 1000).toISOString()
        return {
          id: Number(agent.id),
          name: agent.name,
          description: agent.description,
          endpoint: agent.endpoint,
          capabilities: [...agent.capabilities],
          owner: agent.owner,
          signer: agent.signer === zeroAddress ? null : agent.signer,
          isActive: agent.isActive,
          createdAt,
          updatedAt: createdAt,
        }
      },
    },
  })
}
