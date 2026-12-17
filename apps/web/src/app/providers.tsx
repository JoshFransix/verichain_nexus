'use client'

import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { WagmiProvider } from 'wagmi'
import { Toaster } from 'sonner'
import { appKit } from '@/lib/web3/appkit'
import { config } from '@/lib/web3/config'
import { useTheme } from '@/lib/theme'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  const theme = useTheme()

  useEffect(() => {
    if (theme) appKit.setThemeMode(theme)
  }, [theme])

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          {children}
          <Toaster theme={theme ?? 'system'} richColors position="bottom-right" closeButton />
        </MotionConfig>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
