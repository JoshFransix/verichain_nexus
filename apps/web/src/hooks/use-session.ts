import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAccount, useSignMessage } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { createSiweMessage } from 'viem/siwe'
import { fetchNonce, fetchSession, signOut, verifySignIn } from '@/lib/api'

const SESSION_KEY = ['session'] as const

export function useSession() {
  const { address } = useAccount()
  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => fetchSession(signal),
    staleTime: 60_000,
  })
  const session = query.data ?? null
  const matchesWallet = !!session && !!address && session.address.toLowerCase() === address.toLowerCase()
  return { ...query, session: matchesWallet ? session : null }
}

export function useSignIn() {
  const queryClient = useQueryClient()
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()

  return useMutation({
    mutationFn: async () => {
      if (!address) throw new Error('Connect a wallet first')
      const { nonce } = await fetchNonce()
      const message = createSiweMessage({
        address,
        chainId: sepolia.id,
        domain: window.location.host,
        uri: window.location.origin,
        nonce,
        version: '1',
        statement: 'Sign in to VeriChain Nexus to send prompts to agents.',
        expirationTime: new Date(Date.now() + 10 * 60 * 1000),
      })
      const signature = await signMessageAsync({ message })
      return verifySignIn(message, signature)
    },
    onSuccess: (session) => queryClient.setQueryData(SESSION_KEY, session),
  })
}

export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: signOut,
    onSettled: () => queryClient.setQueryData(SESSION_KEY, null),
  })
}
