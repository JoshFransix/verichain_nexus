'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronDown, Copy, ExternalLink, LogOut, Wallet } from 'lucide-react'
import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { Button } from '@/components/ui/button'
import { useSignOut } from '@/hooks/use-session'
import { explorer } from '@/lib/explorer'
import { cn, truncateAddress } from '@/lib/utils'

const subscribeNoop = () => () => {}

export function WalletConnect({ compact = false }: { compact?: boolean }) {
  const { address, isConnected } = useAccount()
  const { connect, connectors, isPending } = useConnect()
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

  if (!mounted) {
    return (
      <Button size={size} disabled>
        <Wallet />
        Connect wallet
      </Button>
    )
  }

  if (isConnected && address) {
    return (
      <div className="relative" ref={ref}>
        <Button variant="secondary" size={size} onClick={() => setOpen((prev) => !prev)} aria-expanded={open} aria-haspopup="menu">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
          <span className="font-mono">{truncateAddress(address, 5)}</span>
          <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
        </Button>
        {open && (
          <Menu>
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
            <div className="my-1 border-t" />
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
          </Menu>
        )}
      </div>
    )
  }

  // wagmi can register the same wallet twice (EIP-6963 plus explicit connector)
  const uniqueConnectors = connectors.filter((c, i, arr) => arr.findIndex((x) => x.name === c.name) === i)

  return (
    <div className="relative" ref={ref}>
      <Button size={size} onClick={() => setOpen((prev) => !prev)} disabled={isPending} aria-expanded={open} aria-haspopup="menu">
        <Wallet />
        {isPending ? 'Connecting...' : 'Connect wallet'}
      </Button>
      {open && (
        <Menu>
          <p className="px-2.5 pb-1.5 pt-1 text-xs text-muted-foreground">Choose a wallet</p>
          {uniqueConnectors.map((connector) => (
            <MenuItem
              key={connector.uid}
              icon={Wallet}
              onClick={() => {
                connect({ connector })
                setOpen(false)
              }}
            >
              {connector.name}
            </MenuItem>
          ))}
        </Menu>
      )}
    </div>
  )
}

const menuItemClass =
  'flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none'

function Menu({ children }: { children: React.ReactNode }) {
  return (
    <div role="menu" className="absolute right-0 z-50 mt-2 w-56 animate-fade-in rounded-md border bg-popover p-1 text-popover-foreground shadow-lg">
      {children}
    </div>
  )
}

function MenuItem({ icon: Icon, onClick, children }: { icon: typeof Wallet; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={menuItemClass}>
      <Icon className="h-4 w-4 text-muted-foreground" />
      {children}
    </button>
  )
}
