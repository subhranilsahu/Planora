import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/cn'
import type { Task } from '@/types/database'
import { TaskRow } from './TaskRow'

type Meta = 'due' | 'time' | 'completed'

/** Tasks as one rounded card with hairline dividers, like an inset list in Apple Reminders. */
export function TaskList({ tasks, meta, showProject }: { tasks: Task[]; meta?: Meta; showProject?: boolean }) {
  if (tasks.length === 0) return null
  // Phones: the page already fades in, so per-row entrances would be a second animation on every row.
  const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  return (
    <ul className="card-gradient overflow-hidden rounded-card border border-line shadow-card">
      <AnimatePresence>
        {tasks.map((task, index) => (
          <motion.li
            key={task.id}
            // Rows come in one after another; the delay applies only to arriving, not leaving.
            initial={phone ? false : { opacity: 0, y: 14 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.05 + Math.min(index, 10) * 0.04 },
            }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } }}
            className="task-item overflow-hidden border-b border-line last:border-b-0"
          >
            <TaskRow task={task} meta={meta} showProject={showProject} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

/** A titled task list, e.g. "Overdue" or "Tomorrow · Tue 2 Dec". Renders nothing when empty. */
export function TaskGroup({
  title,
  tasks,
  meta,
  showProject,
  tone = 'default',
}: {
  title: string
  tasks: Task[]
  meta?: Meta
  showProject?: boolean
  tone?: 'default' | 'danger'
}) {
  if (tasks.length === 0) return null
  return (
    <section className="mt-10 first:mt-0">
      <h2
        className={cn(
          'mb-3 flex items-baseline gap-2 px-1 text-xl font-semibold tracking-tight',
          tone === 'danger' ? 'text-danger' : 'text-ink',
        )}
      >
        {title}
        <span className="text-base font-medium tabular-nums text-ink-faint">{tasks.length}</span>
      </h2>
      <TaskList tasks={tasks} meta={meta} showProject={showProject} />
    </section>
  )
}
