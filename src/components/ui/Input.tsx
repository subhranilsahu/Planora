import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const fieldBase =
  'w-full rounded-control border bg-surface/80 px-4 text-base text-ink placeholder:text-ink-faint ' +
  'transition duration-200 focus-visible:border-accent focus-visible:outline-none ' +
  'focus-visible:ring-4 focus-visible:ring-accent/20 disabled:opacity-50'

type FieldExtras = {
  label?: string
  /** Helper text shown under the field. */
  hint?: string
  /** Error text. Replaces the hint and turns the border red. */
  error?: string
}

function FieldFrame({
  id,
  label,
  hint,
  error,
  children,
}: FieldExtras & { id: string; children: ReactNode }) {
  const message = error ?? hint
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      {children}
      {message && (
        <p id={`${id}-msg`} className={cn('text-[13px]', error ? 'text-danger' : 'text-ink-muted')}>
          {message}
        </p>
      )}
    </div>
  )
}

export type InputProps = ComponentProps<'input'> & FieldExtras

export function Input({ label, hint, error, id, className, ...rest }: InputProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error}>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
        className={cn(fieldBase, 'h-11', error ? 'border-danger' : 'border-line', className)}
        {...rest}
      />
    </FieldFrame>
  )
}

export type TextareaProps = ComponentProps<'textarea'> & FieldExtras

export function Textarea({ label, hint, error, id, className, ...rest }: TextareaProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error}>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
        className={cn(fieldBase, 'min-h-28 resize-y py-3', error ? 'border-danger' : 'border-line', className)}
        {...rest}
      />
    </FieldFrame>
  )
}
