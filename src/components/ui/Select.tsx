import { useId, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import { fieldBase } from './Input'

export type SelectProps = ComponentProps<'select'> & { label?: string }

/** A dropdown that matches Input. Uses the native <select>, so it works well with keyboards and on phones. */
export function Select({ label, id, className, children, ...rest }: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select id={fieldId} className={cn(fieldBase, 'h-11 appearance-none border-line pr-10', className)} {...rest}>
          {children}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  )
}
