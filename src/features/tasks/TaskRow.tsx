import { useEffect, useRef, useState } from 'react'
import { BellIcon, PencilIcon, RepeatIcon, TrashIcon } from '@/components/icons'
import { Checkbox, PriorityMark } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dueDate, formatDue, formatTime, isOverdue, relativeDay } from '@/lib/dates'
import type { Task } from '@/types/database'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { useTags } from '@/features/tags/TagsProvider'
import { useTaskEditor } from './TaskEditorProvider'
import { useTasks } from './TasksProvider'
import { startTaskDrag } from './useTaskDrop'

type TaskRowProps = {
  task: Task
  /** What to show in the details line: the due date, just the time (under a day heading), or when it was completed. */
  meta?: 'due' | 'time' | 'completed'
  /** Show the project name. Turn off where the project is already obvious. */
  showProject?: boolean
}

/** How long the finished tick stays visible before the task leaves the list. */
const COMPLETE_DELAY_MS = 900

/** One task row. Tick it, click it to edit, or drag it onto a project or a calendar day. */
export function TaskRow({ task, meta = 'due', showProject = true }: TaskRowProps) {
  const { setCompleted, removeTask } = useTasks()
  const { projects } = useProjects()
  const { tagsByTask } = useTags()
  const taskTags = tagsByTask.get(task.id) ?? []
  const project = showProject && task.project_id ? projects.find((p) => p.id === task.project_id) : undefined
  const { openEdit } = useTaskEditor()

  // Completing shows the tick first, then removes the row a moment later.
  const [pendingDone, setPendingDone] = useState(false)
  const [dragging, setDragging] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const done = task.completed_at !== null || pendingDone

  // Delete asks twice: the first tap turns the button into "Sure?" for a few seconds.
  const [armed, setArmed] = useState(false)
  const armTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(armTimer.current), [])

  function handleDelete() {
    if (!armed) {
      setArmed(true)
      armTimer.current = window.setTimeout(() => setArmed(false), 3000)
      return
    }
    window.clearTimeout(armTimer.current)
    removeTask(task.id)
  }

  function handleToggle(next: boolean) {
    if (next) {
      setPendingDone(true)
      timer.current = window.setTimeout(() => setCompleted(task.id, true), COMPLETE_DELAY_MS)
    } else {
      window.clearTimeout(timer.current)
      setPendingDone(false)
      setCompleted(task.id, false)
    }
  }

  const due = dueDate(task)
  let metaText: string | null = null
  if (meta === 'completed' && task.completed_at) metaText = `Done ${relativeDay(new Date(task.completed_at))}`
  else if (meta === 'time') metaText = task.due_has_time && due ? formatTime(due) : null
  else if (meta === 'due') metaText = formatDue(task)

  const overdue = !done && meta === 'due' && isOverdue(task)
  const hasReminder = typeof task.remind_minutes === 'number' && task.due_has_time
  const hasDetails =
    metaText || project || task.priority !== 'none' || taskTags.length > 0 || task.recurrence_rule || hasReminder

  return (
    <div
      className={cn(
        'flex items-start gap-3.5 px-4 py-3.5 sm:px-5',
        dragging && 'opacity-50',
      )}
      draggable={!done}
      onDragStart={(event) => {
        startTaskDrag(event, task.id)
        // Dim the row only after the browser has taken its drag picture.
        window.setTimeout(() => setDragging(true), 0)
      }}
      onDragEnd={() => setDragging(false)}
    >
      <Checkbox
        className="mt-px"
        checked={done}
        onCheckedChange={handleToggle}
        label={done ? `Mark incomplete: ${task.title}` : `Complete: ${task.title}`}
      />

      <button
        type="button"
        onClick={() => openEdit(task)}
        className="min-w-0 flex-1 rounded-control text-left"
        aria-label={`Edit task: ${task.title}`}
      >
        <span className="block text-[1.0625rem] font-medium leading-snug">
          <span className={cn('task-title', done && 'task-title-done text-ink-faint')}>{task.title}</span>
        </span>
        {task.description && <span className="mt-0.5 line-clamp-1 block text-base text-ink-muted">{task.description}</span>}

        {hasDetails && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
            {metaText && <span className={cn('tabular-nums', overdue && 'text-danger')}>{metaText}</span>}
            {project && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                <span className="truncate">{project.name}</span>
              </span>
            )}
            {task.priority !== 'none' && <PriorityMark priority={task.priority} showLabel />}
            {taskTags.slice(0, 4).map((tag) => (
              <span key={tag.id} className="text-accent">
                #{tag.name}
              </span>
            ))}
            {taskTags.length > 4 && <span>+{taskTags.length - 4}</span>}
            {task.recurrence_rule && (
              <span title="Repeats">
                <RepeatIcon className="size-4" />
                <span className="sr-only">Repeats</span>
              </span>
            )}
            {hasReminder && (
              <span title="Reminder set">
                <BellIcon className="size-4" />
                <span className="sr-only">Reminder set</span>
              </span>
            )}
          </span>
        )}
      </button>

      <div className="flex shrink-0 items-center gap-2 self-center">
        <button type="button" onClick={() => openEdit(task)} className="y2k-btn" aria-label={`Edit ${task.title}`}>
          <PencilIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={handleDelete}
          onBlur={() => setArmed(false)}
          data-armed={armed}
          className="y2k-btn y2k-delete"
          aria-label={armed ? `Confirm delete ${task.title}` : `Delete ${task.title}`}
        >
          {armed ? 'Sure?' : <TrashIcon className="size-4" />}
        </button>
      </div>
    </div>
  )
}
