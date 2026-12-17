'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Copy, ExternalLink, LogOut, Settings2, Wallet } from 'lucide-react'
import { useAppKit, useAppKitAccount, useAppKitState, useDisconnect } from '@reown/appkit/react'
import { useAccount } from 'wagmi'
import { Button } from '@/components/ui/button'
import { useSignOut } from '@/hooks/use-session'
import { explorer } from '@/lib/explorer'
import { cn, truncateAddress } from '@/lib/utils'

const subscribeNoop = () => () => {}

export function WalletConnect({ compact = false }: { compact?: boolean }) {
  const { address, isConnected, isConnecting, isReconnecting } = useAccount()
  const { embeddedWalletInfo } = useAppKitAccount()
  const { open: openModal } = useAppKit()
  const { open: isModalOpen } = useAppKitState()
  const { disconnect } = useDisconnect()
  const signOut = useSignOut()
  const [open, setOpen] = useState(false)
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const size = compact ? 'sm' : 'md'

  if (!mounted || isReconnecting) {
    return (
      <Button size={size} disabled>
        <Wallet />
        Connect
      </Button>
    )
  }

  if (!isConnected || !address) {
    return (
      <Button size={size} onClick={() => openModal()} isLoading={isConnecting || isModalOpen}>
        {!(isConnecting || isModalOpen) && <Wallet />}
        Connect
      </Button>
    )
  }

  const identity = embeddedWalletInfo?.user?.email ?? embeddedWalletInfo?.user?.username ?? null

  return (
    <div className="relative" ref={ref}>
      <Button variant="secondary" size={size} onClick={() => setOpen((prev) => !prev)} aria-expanded={open} aria-haspopup="menu">
        <Avatar address={address} />
        <span className={cn('max-w-[9rem] truncate', !identity && 'font-mono')}>{identity ?? truncateAddress(address, 5)}</span>
        <ChevronDown className={cn('transition-transform duration-200', open && 'rotate-180')} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="glass absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-lg border border-border/70 p-1.5 text-popover-foreground"
          >
            <div className="mb-1 flex items-center gap-3 rounded-md px-2.5 py-2">
              <Avatar address={address} large />
              <div className="min-w-0">
                {identity && <p className="truncate text-sm font-medium">{identity}</p>}
                <p className="truncate font-mono text-xs text-muted-foreground">{truncateAddress(address, 6)}</p>
              </div>
            </div>
            <div className="my-1 border-t border-border/70" />
            <MenuItem
              icon={Copy}
              onClick={() => {
                navigator.clipboard.writeText(address)
                setOpen(false)
              }}
            >
              Copy address
            </MenuItem>
            <a
              role="menuitem"
              href={explorer.address(address)}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className={menuItemClass}
            >
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
              View on Etherscan
            </a>
            <MenuItem
              icon={Settings2}
              onClick={() => {
                openModal({ view: 'Account' })
                setOpen(false)
              }}
            >
              Wallet settings
            </MenuItem>
            <div className="my-1 border-t border-border/70" />
            <MenuItem
              icon={LogOut}
              onClick={() => {
                signOut.mutate()
                disconnect()
                setOpen(false)
              }}
            >
              Disconnect
            </MenuItem>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Avatar({ address, large = false }: { address: string; large?: boolean }) {
  const hue = parseInt(address.slice(2, 8), 16) % 360
  return (
    <span
      aria-hidden
      className={cn('shrink-0 rounded-full ring-1 ring-white/20', large ? 'h-8 w-8' : 'h-4 w-4')}
      style={{
        background: `radial-gradient(circle at 30% 30%, hsl(${hue} 95% 70%), hsl(${(hue + 80) % 360} 85% 50%) 60%, hsl(${(hue + 160) % 360} 80% 30%))`,
      }}
    />
  )
}

const menuItemClass =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent/70 focus-visible:bg-accent/70 focus-visible:outline-none'

function MenuItem({ icon: Icon, onClick, children }: { icon: typeof Wallet; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={menuItemClass}>
      <Icon className="h-4 w-4 text-muted-foreground" />
      {children}
    </button>
  )
}
