import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { EyeIcon, EyeOffIcon } from '@/components/icons'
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

export function Input({ label, hint, error, id, className, type, ...rest }: InputProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  // Password fields get an eye button that shows or hides what was typed.
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const input = (
    <input
      id={fieldId}
      type={isPassword && visible ? 'text' : type}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
      className={cn(fieldBase, 'h-11', isPassword && 'pr-12', error ? 'border-danger' : 'border-line', className)}
      {...rest}
    />
  )
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error}>
      {isPassword ? (
        <div className="relative">
          {input}
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink"
          >
            {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
          </button>
        </div>
      ) : (
        input
      )}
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
