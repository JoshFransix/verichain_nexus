import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
  as?: 'h1' | 'h2' | 'h3'
}

export function EmptyState({ icon: Icon, title, description, action, className, as: Heading = 'h3' }: EmptyStateProps) {
  return (
    <div className={cn('glass flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-14 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border bg-card text-muted-foreground">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      )}
      <Heading className="text-sm font-semibold">{title}</Heading>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
