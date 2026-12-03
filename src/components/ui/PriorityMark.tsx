import { cn } from '@/lib/cn'
import type { TaskPriority } from '@/types/database'

export const priorityMeta: Record<TaskPriority, { label: string; dot: string }> = {
  none: { label: 'No priority', dot: 'bg-ink-faint' },
  low: { label: 'Low', dot: 'bg-p-low' },
  medium: { label: 'Medium', dot: 'bg-p-medium' },
  high: { label: 'High', dot: 'bg-p-high' },
}

/**
 * A small colored dot for a task's priority. In lists (showLabel off) tasks
 * with no priority show nothing, so the list stays quiet.
 */
export function PriorityMark({ priority, showLabel = false }: { priority: TaskPriority; showLabel?: boolean }) {
  if (priority === 'none' && !showLabel) return null
  const { label, dot } = priorityMeta[priority]
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
      <span aria-hidden className={cn('size-2 rounded-full', dot)} />
      {showLabel ? label : <span className="sr-only">{label} priority</span>}
    </span>
  )
}
