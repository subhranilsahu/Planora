import type { ReactNode } from 'react'
import { motion } from 'motion/react'

/** Friendly message for lists with nothing in them yet. */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center px-6 py-20 text-center"
    >
      {icon && (
        <div className="mb-5 grid size-16 place-items-center rounded-full bg-sunken text-ink-faint [&_svg]:size-8">
          {icon}
        </div>
      )}
      <h3 className="font-display text-2xl">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-base text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  )
}
