import type { ComponentProps } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const variants = {
  primary: cn(
    'relative overflow-hidden bg-brand-gradient text-primary-foreground shadow-glow',
    'before:pointer-events-none before:absolute before:inset-y-0 before:-left-1/2 before:w-1/2 before:-skew-x-12',
    'before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent before:opacity-0',
    'hover:brightness-110 hover:before:animate-shimmer hover:before:opacity-100',
  ),
  secondary: 'glass border border-border/80 text-foreground hover:border-primary/40 hover:bg-accent/60',
  ghost: 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
  destructive: 'bg-destructive text-destructive-foreground shadow-[0_8px_24px_-10px_hsl(var(--destructive)/0.6)] hover:brightness-110',
} as const

const sizes = {
  sm: 'h-8 gap-1.5 px-3 text-xs',
  md: 'h-9 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-6 text-sm',
  icon: 'h-8 w-8',
} as const

export interface ButtonStyleProps {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

export function buttonVariants({ variant = 'primary', size = 'md' }: ButtonStyleProps = {}) {
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium',
    'transition-[transform,filter,background-color,border-color,color,box-shadow] duration-200 active:scale-[0.97]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    'disabled:pointer-events-none disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4',
    variants[variant],
    sizes[size],
  )
}

interface ButtonProps extends ComponentProps<'button'>, ButtonStyleProps {
  isLoading?: boolean
}

export function Button({ className, variant, size, isLoading, disabled, children, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
