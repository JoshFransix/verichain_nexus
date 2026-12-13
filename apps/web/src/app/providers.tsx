'use client'

import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { Toaster } from 'sonner'
import { config } from '@/lib/web3/config'
import { useTheme } from '@/lib/theme'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  const theme = useTheme()

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster theme={theme ?? 'system'} richColors position="bottom-right" closeButton />
      </QueryClientProvider>
    </WagmiProvider>
  )
}
