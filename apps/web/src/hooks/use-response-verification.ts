import { useQuery } from '@tanstack/react-query'
import { agentResponseTypedData } from '@verichain-nexus/contracts'
import { verifyTypedData, zeroAddress, type Address, type Hex } from 'viem'
import { useReadContract } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { agentRegistryContract } from '@/lib/web3/contract'

export function useOnChainSigner(agentId: number) {
  const { data, ...query } = useReadContract({
    ...agentRegistryContract,
    functionName: 'getAgentById',
    args: [BigInt(agentId)],
    chainId: sepolia.id,
  })
  const signer = data && data.signer !== zeroAddress ? data.signer : null
  return { ...query, signer }
}

export interface VerificationInput {
  agentId: number
  requestId: string
  prompt: string
  response: string
  signature: Hex
  signer: Address
}

export function useResponseVerification(input: VerificationInput | null) {
  return useQuery({
    queryKey: ['response-verification', input?.requestId, input?.signer],
    enabled: input !== null,
    staleTime: Infinity,
    queryFn: () => {
      const { agentId, requestId, prompt, response, signature, signer } = input as VerificationInput
      const typedData = agentResponseTypedData(sepolia.id, agentRegistryContract.address, {
        agentId,
        requestId,
        prompt,
        response,
      })
      return verifyTypedData({ ...typedData, address: signer, signature }).catch(() => false)
    },
  })
}
