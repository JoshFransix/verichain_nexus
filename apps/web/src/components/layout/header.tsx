'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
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

function Nav({ pathname, indicatorId }: { pathname: string; indicatorId: string }) {
  return NAV_ITEMS.map((item) => {
    const active = item.match(pathname)
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {active && (
          <motion.span
            layoutId={indicatorId}
            className="absolute inset-0 rounded-md bg-accent/80"
            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            aria-hidden
          />
        )}
        <span className="relative">{item.label}</span>
      </Link>
    )
  })
}

export function Header() {
  const pathname = usePathname()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)

  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12))

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <div
        className={cn(
          'container rounded-xl border transition-[background-color,border-color,box-shadow] duration-300',
          scrolled ? 'glass border-border/70' : 'border-transparent bg-transparent',
        )}
      >
        <div className="flex h-14 items-center gap-3">
          <Logo />
          <span className="hidden items-center gap-1.5 rounded-full border border-border/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
            <span className="relative flex h-1.5 w-1.5" aria-hidden>
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            sepolia
          </span>
          <nav aria-label="Main" className="ml-2 hidden items-center gap-1 md:flex">
            <Nav pathname={pathname} indicatorId="nav-desktop" />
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
        <nav aria-label="Main" className="flex items-center gap-1 pb-2 md:hidden">
          <Nav pathname={pathname} indicatorId="nav-mobile" />
          <Link href="/agents/new" className="ml-auto px-2.5 py-1.5 text-sm text-primary sm:hidden">
            Register
          </Link>
        </nav>
      </div>
    </header>
  )
}
