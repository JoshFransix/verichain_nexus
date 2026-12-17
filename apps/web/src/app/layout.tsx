import './global.css'
import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Aurora } from '@/components/layout/aurora'
import { Footer } from '@/components/layout/footer'
import { Header } from '@/components/layout/header'
import { themeScript } from '@/lib/theme-script'
import { Providers } from './providers'

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'VeriChain Nexus',
    template: '%s | VeriChain Nexus',
  },
  icons: { icon: '/icon.svg' },
  description:
    'An on-chain registry for AI agents on Sepolia, with an indexed API, an authenticated invocation gateway and responses verified against signers stored in the contract.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9f9fd' },
    { media: '(prefers-color-scheme: dark)', color: '#07060d' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <div className="flex min-h-screen flex-col overflow-x-clip">
            <Aurora />
            <Header />
            <main className="container flex-1 py-8 md:py-10">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  )
}
