import { addDays, format, isSameDay, startOfDay } from 'date-fns'
import { useState } from 'react'
import { CloseIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Checkbox, useToast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dueDate, dueDay, formatTime, startOfToday } from '@/lib/dates'
import { useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { useTasks } from '@/features/tasks/TasksProvider'
import { startTaskDrag, useTaskDrop } from '@/features/tasks/useTaskDrop'
import type { Task } from '@/types/database'
import { SLOT_MINUTES, minutesOf, planDay, tasksToSchedule } from './slots'

type SlotProps = {
  start: Date
  isNow: boolean
  tasks: Task[]
  /** True while a task has been picked from the list and is waiting for a slot. */
  placing: boolean
  onAdd: () => void
  onPlace: () => void
  onDropTask: (taskId: string) => void
}

/** One half hour. Tap it to add a task (or to place the picked one), or drop a task on it. */
function Slot({ start, isNow, tasks, placing, onAdd, onPlace, onDropTask }: SlotProps) {
  const { over, props } = useTaskDrop(onDropTask)
  const { setCompleted, updateTask } = useTasks()
  const { openEdit } = useTaskEditor()
  const onTheHour = start.getMinutes() === 0
  const label = format(start, 'h:mm a')

  return (
    <div
      {...props}
      className={cn(
        'flex border-t transition-colors duration-150',
        onTheHour ? 'border-line' : 'border-dashed border-line/60',
        isNow && 'bg-accent-soft/60',
        over && 'bg-accent-soft ring-2 ring-inset ring-accent/60',
      )}
    >
      <div className="w-14 shrink-0 pr-3 pt-2 text-right text-xs tabular-nums text-ink-faint sm:w-16">
        {onTheHour ? format(start, 'h a') : ''}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 border-l border-line py-1 pl-2 pr-1.5">
        {tasks.map((task) => {
          const at = dueDate(task)
          return (
            <div
              key={task.id}
              draggable
              onDragStart={(event) => startTaskDrag(event, task.id)}
              className="flex items-center gap-2.5 rounded-control border border-accent/30 bg-accent-soft px-2.5 py-1.5"
            >
              <Checkbox checked={false} onCheckedChange={() => setCompleted(task.id, true)} label={`Complete: ${task.title}`} />
              <button type="button" onClick={() => openEdit(task)} className="min-w-0 flex-1 text-left" aria-label={`Edit task: ${task.title}`}>
                <span className="block truncate text-[0.95rem] leading-tight">{task.title}</span>
                {at && <span className="text-xs tabular-nums text-ink-muted">{formatTime(at)}</span>}
              </button>
              <button
                type="button"
                className="y2k-btn"
                aria-label={`Remove the time from ${task.title}`}
                onClick={() =>
                  at &&
                  updateTask(task.id, { due_at: startOfDay(at).toISOString(), due_has_time: false, remind_minutes: null })
                }
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
          )
        })}
        <button
          type="button"
          onClick={placing ? onPlace : onAdd}
          aria-label={placing ? `Place the task at ${label}` : `Add a task at ${label}`}
          className={cn(
            'w-full rounded-control text-left text-sm transition-colors duration-150',
            tasks.length ? 'h-6' : 'h-9',
            placing
              ? 'px-2 text-accent/80 hover:bg-accent/10'
              : 'px-2 text-transparent hover:bg-sunken hover:text-ink-faint focus-visible:text-ink-faint',
          )}
        >
          {placing ? `Place at ${label}` : `+ Add at ${label}`}
        </button>
      </div>
    </div>
  )
}

/** Plan a day in time slots: drag (or tap) tasks from "To schedule" onto a time, or tap a slot to add one there. */
export function PlanView() {
  const { tasks, updateTask } = useTasks()
  const { openNew } = useTaskEditor()
  const { show } = useToast()
  const today = startOfToday()
  const [day, setDay] = useState(today)
  const [picked, setPicked] = useState<string | null>(null)

  const isToday = isSameDay(day, today)
  const { bySlot, first, last, planned: plannedCount } = planDay(tasks, day)
  const toSchedule = tasksToSchedule(tasks, day, today).slice(0, 30)

  const slots: Date[] = []
  for (let hour = first; hour <= last; hour += 1) {
    for (let minute = 0; minute < 60; minute += SLOT_MINUTES) {
      const start = new Date(day)
      start.setHours(hour, minute, 0, 0)
      slots.push(start)
    }
  }
  const nowMinutes = minutesOf(new Date())

  function place(taskId: string, start: Date) {
    if (!tasks.some((task) => task.id === taskId)) return
    updateTask(taskId, { due_at: start.toISOString(), due_has_time: true })
    show(`Scheduled for ${format(start, 'h:mm a')}.`)
    setPicked(null)
  }

  return (
    <>
      <PageHeader
        title="Plan"
        subtitle={`${format(day, 'EEEE, d MMMM')}${plannedCount > 0 ? ` · ${plannedCount} planned` : ''}`}
        actions={
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>
              ‹
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDay(today)}>
              Today
            </Button>
            <Button size="sm" variant="ghost" aria-label="Next day" onClick={() => setDay(addDays(day, 1))}>
              ›
            </Button>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {/* Tasks waiting for a time. On phones this comes first, so you pick before you scroll the day. */}
        <section className="card-gradient rounded-card border border-line p-4 shadow-card lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1">
          <h2 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
            To schedule
            <span className="text-base font-medium tabular-nums text-ink-faint">{toSchedule.length}</span>
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Drag a task onto a time, or tap it and then tap a slot.</p>

          {picked && (
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="mt-3 w-full rounded-control bg-accent-soft px-3 py-2 text-left text-sm text-accent"
            >
              Now tap a time slot below. Tap here to cancel.
            </button>
          )}

          {toSchedule.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Everything for this day has a time.</p>
          ) : (
            <ul className="mt-3 flex max-h-72 flex-col gap-1.5 overflow-y-auto lg:max-h-[60dvh]">
              {toSchedule.map((task) => {
                const taskDay = dueDay(task)
                const overdue = taskDay !== null && taskDay < today
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      draggable
                      onDragStart={(event) => startTaskDrag(event, task.id)}
                      onClick={() => setPicked(picked === task.id ? null : task.id)}
                      aria-pressed={picked === task.id}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-control border px-3 py-2.5 text-left transition-colors duration-150',
                        picked === task.id ? 'border-accent bg-accent-soft' : 'border-line bg-surface/50 hover:bg-sunken',
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate text-[0.95rem]">{task.title}</span>
                      {overdue && <span className="text-xs text-danger">Overdue</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* The day, half hour by half hour. */}
        <section aria-label="Day timeline" className="card-gradient overflow-hidden rounded-card border border-line shadow-card lg:col-start-1 lg:row-start-1">
          {slots.map((start) => {
            const key = minutesOf(start)
            return (
              <Slot
                key={key}
                start={start}
                isNow={isToday && nowMinutes >= key && nowMinutes < key + SLOT_MINUTES}
                tasks={bySlot.get(key) ?? []}
                placing={picked !== null}
                onAdd={() => openNew({ defaultDue: start })}
                onPlace={() => picked && place(picked, start)}
                onDropTask={(taskId) => place(taskId, start)}
              />
            )
          })}
        </section>
      </div>
    </>
  )
}
