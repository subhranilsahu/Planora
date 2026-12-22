import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { PlusIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, useToast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dueDay, rescheduleTo, startOfToday, toDateInput } from '@/lib/dates'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskList } from '@/features/tasks/TaskList'
import { useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { useTasks } from '@/features/tasks/TasksProvider'
import { useTaskDrop } from '@/features/tasks/useTaskDrop'
import type { Task } from '@/types/database'

const WEEK_OPTIONS = { weekStartsOn: 1 } as const
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const byTime = (a: Task, b: Task) => new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime()

type DayCellProps = {
  day: Date
  month: Date
  today: Date
  selected: boolean
  count: number
  titles: string[]
  onSelect: () => void
  onAdd: () => void
  onDropTask: (taskId: string) => void
}

/** One day in the grid. Click to select it, or drop a task on it to reschedule. */
function DayCell({ day, month, today, selected, count, titles, onSelect, onAdd, onDropTask }: DayCellProps) {
  const { over, props } = useTaskDrop(onDropTask)
  const overdue = count > 0 && day < today

  return (
    // The cell is a div so it can hold two buttons: select the day, and add a task on it.
    <div
      {...props}
      className={cn(
        'group relative border-b border-r border-line transition duration-200 [&:nth-child(7n)]:border-r-0',
        selected ? 'bg-accent-soft' : 'hover:bg-sunken/70',
        over && 'bg-accent-soft ring-2 ring-inset ring-accent/60',
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${format(day, 'EEEE d MMMM')}, ${count} ${count === 1 ? 'task' : 'tasks'}`}
        onClick={onSelect}
        className={cn(
          'flex h-20 w-full flex-col items-start gap-1 p-1.5 text-left text-base sm:h-28 sm:p-2 lg:h-32',
          isSameMonth(day, month) ? 'text-ink' : 'text-ink-faint',
        )}
      >
      <span
        className={cn(
          'grid size-8 place-items-center rounded-full font-semibold tabular-nums',
          isSameDay(day, today) && 'bg-brand text-accent-ink',
        )}
      >
        {format(day, 'd')}
      </span>
      {count > 0 && (
        <span
          className={cn('text-sm font-semibold tabular-nums sm:hidden', overdue ? 'text-danger' : 'text-accent')}
        >
          {count}
        </span>
      )}
      <span className="hidden w-full min-w-0 flex-col gap-1 sm:flex">
        {titles.slice(0, 2).map((title, index) => (
          <span
            key={index}
            className={cn(
              'truncate rounded-md px-1.5 py-0.5 text-[13px] font-medium',
              overdue ? 'bg-danger/10 text-danger' : 'bg-accent/10 text-accent',
            )}
          >
            {title}
          </span>
        ))}
        {count > 2 && <span className="px-1 text-[13px] text-ink-muted">+{count - 2} more</span>}
      </span>
      </button>
      <button
        type="button"
        aria-label={`Add a task on ${format(day, 'd MMMM')}`}
        onClick={onAdd}
        className={cn(
          // Hidden on phones: the cell is too narrow and it would sit on top of the date. The add bar below does the job there.
          'absolute right-1.5 top-1.5 hidden size-7 place-items-center rounded-full bg-accent-fill text-accent-ink shadow-card transition duration-150 hover:scale-110 focus-visible:opacity-100 group-hover:opacity-100 sm:grid',
          selected ? 'opacity-100' : 'opacity-0',
        )}
      >
        <PlusIcon className="size-3.5" />
      </button>
    </div>
  )
}

/** Month grid. Pick a day to see and add its tasks, or drag a task onto a day to reschedule it. */
export function CalendarView() {
  const { tasks, updateTask } = useTasks()
  const { show } = useToast()
  const { openNew } = useTaskEditor()
  const today = startOfToday()
  const [month, setMonth] = useState(() => startOfMonth(today))
  const [selected, setSelected] = useState(today)
  // Which way the month moved last, so the grid slides in from that side.
  const direction = useRef(1)

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), WEEK_OPTIONS),
    end: endOfWeek(endOfMonth(month), WEEK_OPTIONS),
  })

  // Open tasks grouped by the day they are due.
  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const task of tasks) {
      if (task.completed_at) continue
      const day = dueDay(task)
      if (!day) continue
      const key = toDateInput(day)
      const list = map.get(key)
      if (list) list.push(task)
      else map.set(key, [task])
    }
    return map
  }, [tasks])

  const selectedTasks = [...(byDay.get(toDateInput(selected)) ?? [])].sort(byTime)

  function showMonth(next: Date) {
    direction.current = next.getTime() >= month.getTime() ? 1 : -1
    setMonth(startOfMonth(next))
  }

  function go(target: Date) {
    showMonth(target)
    setSelected(target)
  }

  function moveTaskTo(taskId: string, day: Date) {
    const task = tasks.find((item) => item.id === taskId)
    if (!task) return
    updateTask(taskId, rescheduleTo(task, day))
    show(`Moved to ${format(day, 'EEE d MMM')}.`)
  }

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle={format(month, 'MMMM yyyy')}
        actions={
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" aria-label="Previous month" onClick={() => showMonth(addMonths(month, -1))}>
              ‹
            </Button>
            <Button size="sm" variant="ghost" onClick={() => go(today)}>
              Today
            </Button>
            <Button size="sm" variant="ghost" aria-label="Next month" onClick={() => showMonth(addMonths(month, 1))}>
              ›
            </Button>
          </div>
        }
      />

      <div className="card-gradient overflow-hidden rounded-card border border-line shadow-card">
        <div className="grid grid-cols-7 border-b border-line text-center text-sm font-medium text-ink-faint">
          {WEEKDAYS.map((name) => (
            <div key={name} className="py-3">
              {name}
            </div>
          ))}
        </div>
        <motion.div
          key={month.getTime()}
          className="grid grid-cols-7"
          initial={{ opacity: 0, x: direction.current * 28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {days.map((day) => (
            <DayCell
              key={day.getTime()}
              day={day}
              month={month}
              today={today}
              selected={isSameDay(day, selected)}
              count={byDay.get(toDateInput(day))?.length ?? 0}
              titles={[...(byDay.get(toDateInput(day)) ?? [])].sort(byTime).map((task) => task.title)}
              onSelect={() => setSelected(day)}
              onAdd={() => {
                setSelected(day)
                openNew({ defaultDue: day })
              }}
              onDropTask={(taskId) => moveTaskTo(taskId, day)}
            />
          ))}
        </motion.div>
      </div>

      <section className="mt-10">
        <motion.h2
          key={selected.getTime()}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mb-4 px-1 font-display text-2xl"
        >
          {format(selected, 'EEEE, d MMMM')}
        </motion.h2>
        <QuickAdd defaultDue={selected} placeholder={`Add a task for ${format(selected, 'd MMM')}…`} />
        {selectedTasks.length === 0 ? (
          <p className="px-1 text-base text-ink-muted">Nothing due this day.</p>
        ) : (
          <TaskList tasks={selectedTasks} meta="time" />
        )}
      </section>
    </>
  )
}
