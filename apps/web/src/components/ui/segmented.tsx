'use client'

import { useId, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

interface SegmentedProps<T extends string> {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: ReactNode; title?: string }[]
}

export function Segmented<T extends string>({ label, value, onChange, options }: SegmentedProps<T>) {
  const indicatorId = useId()

  return (
    <div role="radiogroup" aria-label={label} className="glass inline-flex h-9 items-center rounded-md border border-border/70 p-0.5">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex h-full items-center gap-1.5 rounded-[7px] px-2.5 text-xs font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:h-3.5 [&_svg]:w-3.5',
              selected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {selected && (
              <motion.span
                layoutId={indicatorId}
                className="absolute inset-0 rounded-[7px] border border-primary/25 bg-primary/10 shadow-sm"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                aria-hidden
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
