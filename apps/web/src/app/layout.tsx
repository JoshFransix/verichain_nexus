import './global.css'
import type { Metadata } from 'next'
import { Header } from '@/components/layout/header'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: {
    default: 'VeriChain Nexus',
    template: '%s | VeriChain Nexus',
  },
  description: 'A decentralized registry for discovering and interacting with AI agents on Ethereum.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body suppressHydrationWarning>
        <Providers>
          <div className="min-h-screen bg-background text-foreground">
            <Header />
            <main className="container mx-auto px-4 py-8">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  )
}
