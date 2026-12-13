'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { explorer } from '@/lib/explorer'
import { cn, truncateAddress } from '@/lib/utils'

interface HashProps {
  value: string
  kind: 'address' | 'tx'
  full?: boolean
  className?: string
}

export function Hash({ value, kind, full = false, className }: HashProps) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1 font-mono text-[13px]', className)}>
      <span className={full ? 'break-all' : 'truncate'} title={value}>
        {full ? value : truncateAddress(value, kind === 'tx' ? 10 : 6)}
      </span>
      <CopyButton value={value} />
      <a
        href={kind === 'tx' ? explorer.tx(value) : explorer.address(value)}
        target="_blank"
        rel="noreferrer"
        className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        aria-label="View on Etherscan"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </span>
  )
}

export function CopyButton({ value, className }: { value: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
      className={cn(
        'shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground',
        copied && 'text-success hover:text-success',
        className,
      )}
      aria-label={copied ? 'Copied' : 'Copy to clipboard'}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  )
}
