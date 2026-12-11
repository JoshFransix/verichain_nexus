import { agentRegistryAbi } from '@verichain-nexus/contracts'

const address = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS

if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
  throw new Error('NEXT_PUBLIC_CONTRACT_ADDRESS is missing or not a valid address')
}

export const agentRegistryContract = {
  address: address as `0x${string}`,
  abi: agentRegistryAbi,
} as const
