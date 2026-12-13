'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Logo } from './logo'
import { ThemeToggle } from './theme-toggle'
import { WalletConnect } from './wallet-connect'

const NAV_ITEMS = [
  { href: '/agents', label: 'Agents', match: (path: string) => path === '/agents' || /^\/agents\/\d+/.test(path) },
  { href: '/agents/mine', label: 'My agents', match: (path: string) => path === '/agents/mine' },
]

export function Header() {
  const pathname = usePathname()

  const nav = NAV_ITEMS.map((item) => {
    const active = item.match(pathname)
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {item.label}
      </Link>
    )
  })

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container flex h-14 items-center gap-4">
        <Logo />
        <span className="hidden items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
          sepolia
        </span>
        <nav aria-label="Main" className="ml-2 hidden items-center gap-1 md:flex">
          {nav}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/agents/new" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'hidden sm:inline-flex')}>
            <Plus />
            Register agent
          </Link>
          <ThemeToggle />
          <WalletConnect compact />
        </div>
      </div>
      <nav aria-label="Main" className="container flex items-center gap-1 pb-2 md:hidden">
        {nav}
        <Link href="/agents/new" className="ml-auto px-2.5 py-1.5 text-sm text-primary sm:hidden">
          Register
        </Link>
      </nav>
    </header>
  )
}
