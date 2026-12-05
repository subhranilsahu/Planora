import { useEffect, useId, useState, type FormEvent } from 'react'
import { Button, Dialog, Input, Select, Textarea, priorityMeta, useToast } from '@/components/ui'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { TagInput } from '@/features/tags/TagInput'
import { useTags } from '@/features/tags/TagsProvider'
import { sameTagNames } from '@/features/tags/tagUtils'
import { REMINDER_OPTIONS, notificationPermission, requestNotificationPermission } from '@/features/reminders/reminders'
import { cn } from '@/lib/cn'
import { dueDate, fromInputs, toDateInput, toTimeInput } from '@/lib/dates'
import { RECURRENCE_OPTIONS } from '@/lib/recurrence'
import type { Task, TaskPriority } from '@/types/database'
import { useTasks } from './TasksProvider'

const priorities: TaskPriority[] = ['none', 'low', 'medium', 'high']

const minutesOfDay = (date: Date) => date.getHours() * 60 + date.getMinutes()

type TaskFormProps = {
  formId: string
  /** The task being edited, or null when creating a new one. */
  task: Task | null
  /** Pre-filled due day for a new task (e.g. Today view). */
  defaultDue: Date | null
  /** Pre-selected project for a new task. */
  defaultProjectId: string | null
  onDone: () => void
}

/** The form fields. Mounted only while the dialog is open, so it always starts fresh. */
function TaskForm({ formId, task, defaultDue, defaultProjectId, onDone }: TaskFormProps) {
  const { addTask, updateTask } = useTasks()
  const { show } = useToast()
  const { projects } = useProjects()
  const { tags, tagsByTask, setTaskTags } = useTags()

  // The tags this task had when the form opened, so we only save tags if they were changed.
  const [initialTagNames] = useState<string[]>(() => (task ? (tagsByTask.get(task.id) ?? []).map((tag) => tag.name) : []))
  const [tagNames, setTagNames] = useState<string[]>(initialTagNames)

  const initialDue = task ? dueDate(task) : defaultDue
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'none')
  const [projectId, setProjectId] = useState<string | null>(task ? task.project_id : defaultProjectId)
  const [date, setDate] = useState(initialDue ? toDateInput(initialDue) : '')
  // A new task opened from a time slot (Plan page) arrives with its time; day-only dates are midnight.
  const hasTime = task ? task.due_has_time : initialDue !== null && minutesOfDay(initialDue) > 0
  const [time, setTime] = useState(hasTime && initialDue ? toTimeInput(initialDue) : '')
  const [recurrence, setRecurrence] = useState(task?.recurrence_rule ?? '')
  const [remind, setRemind] = useState(task?.remind_minutes != null ? String(task.remind_minutes) : '')
  const [titleError, setTitleError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setTitleError('Give your task a title.')
      return
    }

    const due = fromInputs(date, time)
    // Repeating needs a due date, and a reminder needs a due time. Drop them if those were cleared.
    const values = {
      title: trimmed,
      description,
      priority,
      project_id: projectId,
      ...due,
      recurrence_rule: due.due_at && recurrence ? recurrence : null,
      remind_minutes: due.due_has_time && remind !== '' ? Number(remind) : null,
    }
    if (task) {
      updateTask(task.id, values)
      if (!sameTagNames(tagNames, initialTagNames)) setTaskTags(task.id, tagNames)
    } else {
      const { id, saved } = addTask(values)
      if (tagNames.length > 0) setTaskTags(id, tagNames, saved)
    }
    onDone()
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="grid gap-5" noValidate>
      <Input
        label="Title"
        value={title}
        maxLength={500}
        placeholder="What needs doing?"
        error={titleError}
        onChange={(event) => {
          setTitle(event.target.value)
          if (titleError) setTitleError(undefined)
        }}
      />

      <Textarea
        label="Notes"
        value={description}
        maxLength={10000}
        placeholder="Add details, links or context…"
        onChange={(event) => setDescription(event.target.value)}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Due date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        <Input
          label="Time (optional)"
          type="time"
          value={time}
          disabled={!date}
          hint={date ? undefined : 'Pick a date first.'}
          onChange={(event) => setTime(event.target.value)}
        />
      </div>
      {date && (
        <button
          type="button"
          onClick={() => {
            setDate('')
            setTime('')
          }}
          className="-mt-3 self-start text-[13px] text-ink-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Clear due date
        </button>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Repeat"
          value={date ? recurrence : ''}
          disabled={!date}
          onChange={(event) => setRecurrence(event.target.value)}
        >
          {RECURRENCE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <Select
          label="Reminder"
          value={date && time ? remind : ''}
          onChange={(event) => {
            // A reminder counts back from a clock time, so without one say what to do first.
            if (!date || !time) {
              show(!date ? 'Pick a due date and a time first, then set a reminder.' : 'Set a time first, then choose a reminder.', 'error')
              return
            }
            setRemind(event.target.value)
            // Ask for permission at the moment the person turns a reminder on.
            if (event.target.value !== '' && notificationPermission() === 'default') void requestNotificationPermission()
          }}
        >
          {REMINDER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      <p className="-mt-3 text-[13px] text-ink-faint">
        {!date
          ? 'Pick a due date to repeat this task.'
          : !time
            ? 'Add a time to set a reminder.'
            : 'Turn on "Background reminders" in the sidebar to get these even when Planora is closed.'}
      </p>

      <Select label="Project" value={projectId ?? ''} onChange={(event) => setProjectId(event.target.value || null)}>
        <option value="">Inbox (no project)</option>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </Select>

      <TagInput value={tagNames} onChange={setTagNames} suggestions={tags.map((tag) => tag.name)} />

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium">Priority</legend>
        <div className="flex flex-wrap gap-2">
          {priorities.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="priority"
                value={value}
                checked={priority === value}
                onChange={() => setPriority(value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'inline-flex h-8 items-center gap-2 rounded-control border border-line px-3 text-[13px] text-ink-muted',
                  'transition-colors duration-150 hover:bg-sunken',
                  'peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-ink',
                  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
                )}
              >
                <span aria-hidden className={cn('size-2 rounded-full', priorityMeta[value].dot)} />
                {priorityMeta[value].label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  )
}

type TaskEditorProps = {
  open: boolean
  onClose: () => void
  task: Task | null
  defaultDue: Date | null
  defaultProjectId: string | null
}

/** Dialog for creating and editing a task. */
export function TaskEditor({ open, onClose, task, defaultDue, defaultProjectId }: TaskEditorProps) {
  const formId = useId()
  const { removeTask } = useTasks()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Always start a fresh editing session without the "are you sure?" step showing.
  useEffect(() => {
    if (!open) setConfirmingDelete(false)
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          {task &&
            (confirmingDelete ? (
              <Button
                variant="danger"
                className="mr-auto"
                onClick={() => {
                  removeTask(task.id)
                  onClose()
                }}
              >
                Yes, delete
              </Button>
            ) : (
              <Button variant="ghost" className="mr-auto text-danger" onClick={() => setConfirmingDelete(true)}>
                Delete
              </Button>
            ))}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {task ? 'Save' : 'Add task'}
          </Button>
        </>
      }
    >
      <TaskForm
        formId={formId}
        task={task}
        defaultDue={defaultDue}
        defaultProjectId={defaultProjectId}
        onDone={onClose}
      />
    </Dialog>
  )
}
