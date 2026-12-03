import { useState, type FormEvent } from 'react'
import { PlusIcon } from '@/components/icons'
import { fromInputs, toDateInput } from '@/lib/dates'
import { useTasks } from './TasksProvider'

type QuickAddProps = {
  /** Give new tasks this due day (e.g. today on the Today view). */
  defaultDue?: Date
  /** Put new tasks in this project. */
  projectId?: string
  placeholder?: string
}

/** Type a title, press Enter, done. Details can be added later by opening the task. */
export function QuickAdd({ defaultDue, projectId, placeholder = 'Add a task…' }: QuickAddProps) {
  const { addTask } = useTasks()
  const [title, setTitle] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    const due = defaultDue ? fromInputs(toDateInput(defaultDue), '') : {}
    addTask({ title: trimmed, project_id: projectId ?? null, ...due })
    setTitle('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-8 flex items-center gap-3 card-gradient rounded-card border border-line px-4 shadow-card transition duration-150 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15"
    >
      <PlusIcon className="size-5 shrink-0 text-accent" />
      <input
        value={title}
        maxLength={500}
        placeholder={placeholder}
        aria-label="New task title"
        onChange={(event) => setTitle(event.target.value)}
        className="h-14 min-w-0 flex-1 bg-transparent text-[1.0625rem] text-ink placeholder:text-ink-faint focus:outline-none"
      />
    </form>
  )
}
