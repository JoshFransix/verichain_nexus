import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const tones = {
  neutral: 'border-border/80 bg-muted/70 text-muted-foreground',
  primary: 'border-primary/30 bg-primary/10 text-primary shadow-[0_0_16px_-6px_hsl(var(--primary)/0.6)]',
  success: 'border-success/30 bg-success/10 text-success shadow-[0_0_16px_-6px_hsl(var(--success)/0.6)]',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-destructive/30 bg-destructive/10 text-destructive',
} as const

export type BadgeTone = keyof typeof tones

interface BadgeProps extends ComponentProps<'span'> {
  tone?: BadgeTone
  dot?: boolean
}

export function Badge({ className, tone = 'neutral', dot, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium [&_svg]:h-3.5 [&_svg]:w-3.5',
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5" aria-hidden>
          {tone === 'success' && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-current" />}
          <span className="relative h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  )
}
