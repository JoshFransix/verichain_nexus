import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

const fieldClass = cn(
  'w-full rounded-md border border-input bg-background/60 px-3 text-sm shadow-sm backdrop-blur transition-[border-color,box-shadow,background-color]',
  'placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:bg-background focus-visible:ring-4 focus-visible:ring-ring/15',
  'disabled:cursor-not-allowed disabled:opacity-50',
)

interface FieldProps {
  label?: string
  hint?: ReactNode
  error?: string
}

function Field({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-message`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-message`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type InputProps = ComponentProps<'input'> & FieldProps

export function Input({ className, label, hint, error, value, id, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <Field id={inputId} label={label} hint={hint} error={error}>
      <input
        id={inputId}
        className={cn(fieldClass, 'h-9', error && 'border-destructive focus-visible:ring-destructive/30', className)}
        value={value ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${inputId}-message` : undefined}
        {...props}
      />
    </Field>
  )
}

type TextareaProps = ComponentProps<'textarea'> & FieldProps

export function Textarea({ className, label, hint, error, value, id, ...props }: TextareaProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <Field id={inputId} label={label} hint={hint} error={error}>
      <textarea
        id={inputId}
        className={cn(
          fieldClass,
          'min-h-[88px] resize-y py-2',
          error && 'border-destructive focus-visible:ring-destructive/30',
          className,
        )}
        value={value ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${inputId}-message` : undefined}
        {...props}
      />
    </Field>
  )
}
