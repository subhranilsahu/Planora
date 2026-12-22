import type { ComponentProps } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/cn'

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'checked' | 'onChange'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Accessible name, e.g. the task title. The box itself shows no text. */
  label: string
}

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Completion checkbox. A real <input type="checkbox"> sits underneath (so
 * keyboard and screen readers work); the visible control is drawn on top.
 *
 * Checking plays a short sequence: an accent ring draws itself clockwise
 * around the circle, the circle fills from the centre with a small spring,
 * the tick is drawn in, and one soft ring ripples outward and fades.
 * Unchecking simply reverses the ring and fill.
 */
export function Checkbox({ checked, onCheckedChange, label, disabled, className, ...rest }: CheckboxProps) {
  return (
    <label
      className={cn(
        // The invisible ::before makes the tap target about 44px without changing the layout.
        'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center before:absolute before:-inset-2.5',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onCheckedChange(event.target.checked)}
        {...rest}
      />

      <motion.span
        aria-hidden
        className="group relative flex size-6 items-center justify-center peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent rounded-full"
        whileTap={{ scale: 0.86 }}
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
      >
        {/* One-shot ripple when the task becomes done. */}
        <AnimatePresence>
          {checked && (
            <motion.span
              key="ripple"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
              initial={{ scale: 1, opacity: 0.45 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.18 }}
            />
          )}
        </AnimatePresence>

        <svg viewBox="0 0 24 24" className="size-6 overflow-visible">
          {/* Resting outline; warms to the accent on hover. */}
          <circle
            cx="12"
            cy="12"
            r="10.5"
            fill="none"
            strokeWidth="1.5"
            className={cn(
              'stroke-ink-faint transition-colors duration-200',
              !checked && 'group-hover:stroke-accent',
            )}
          />

          {/* Accent ring that draws clockwise from the top. */}
          <motion.circle
            cx="12"
            cy="12"
            r="10.5"
            fill="none"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="stroke-accent"
            style={{ rotate: -90, transformOrigin: '12px 12px' }}
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: checked ? 0.32 : 0.18, ease: EASE }}
          />

          {/* Fill grows from the centre once the ring is nearly closed. */}
          <motion.circle
            cx="12"
            cy="12"
            r="10.5"
            className="fill-accent-fill"
            initial={false}
            animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            style={{ transformOrigin: '12px 12px' }}
            transition={
              checked
                ? { type: 'spring', stiffness: 380, damping: 24, delay: 0.16 }
                : { duration: 0.16, ease: EASE }
            }
          />

          {/* Tick draws in last. */}
          <motion.path
            d="M7.2 12.4l3.3 3.3 6.3-7"
            fill="none"
            stroke="var(--accent-ink)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={
              checked
                ? { duration: 0.24, ease: EASE, delay: 0.3 }
                : { duration: 0.1 }
            }
          />
        </svg>
      </motion.span>
    </label>
  )
}
