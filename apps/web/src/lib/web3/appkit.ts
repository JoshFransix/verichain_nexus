'use client'

import { createAppKit } from '@reown/appkit/react'
import { sepolia } from '@reown/appkit/networks'
import { networks, reownProjectId, wagmiAdapter } from './config'

const origin = typeof window === 'undefined' ? 'https://verichain.joshfransix.work' : window.location.origin

export const appKit = createAppKit({
  adapters: [wagmiAdapter],
  projectId: reownProjectId,
  networks,
  defaultNetwork: sepolia,
  metadata: {
    name: 'VeriChain Nexus',
    description: 'Verifiable AI agents, registered on-chain.',
    url: origin,
    icons: [`${origin}/icon.svg`],
  },
  // Embedded smart accounts would need a bundler for registry writes; EOAs send them directly.
  defaultAccountTypes: { eip155: 'eoa' },
  features: {
    email: true,
    socials: ['google', 'github', 'x', 'discord', 'apple'],
    emailShowWallets: true,
    analytics: false,
    swaps: false,
    onramp: false,
    send: false,
    history: false,
  },
  themeVariables: {
    '--w3m-accent': 'hsl(252 92% 66%)',
    '--w3m-color-mix': 'hsl(245 30% 6%)',
    '--w3m-color-mix-strength': 20,
    '--w3m-border-radius-master': '3px',
    '--w3m-font-family': 'var(--font-sans), ui-sans-serif, system-ui, sans-serif',
    '--w3m-z-index': 60,
  },
})
