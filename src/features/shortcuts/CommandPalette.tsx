import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '@/components/ui'
import { fieldBase } from '@/components/ui/Input'
import { useProjectEditor } from '@/features/projects/ProjectEditorProvider'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { DEFAULT_FILTERS, searchTasks } from '@/features/search/searchTasks'
import { useTags } from '@/features/tags/TagsProvider'
import { useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { useTasks } from '@/features/tasks/TasksProvider'
import { cn } from '@/lib/cn'
import { formatDue } from '@/lib/dates'
import { GO_SHORTCUTS } from './shortcuts'

type Item = { id: string; group: string; label: string; hint?: string; run: () => void }

const MAX_TASK_RESULTS = 6

function PaletteBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const listId = useId()
  const { tasks } = useTasks()
  const { projects } = useProjects()
  const { tagsByTask } = useTags()
  const { openNew, openEdit } = useTaskEditor()
  const { openNew: openNewProject } = useProjectEditor()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase()
    const commands: Item[] = [
      { id: 'new-task', group: 'Actions', label: 'New task', hint: 'N', run: () => openNew() },
      { id: 'new-project', group: 'Actions', label: 'New project', run: () => openNewProject() },
      ...GO_SHORTCUTS.map((shortcut) => ({
        id: `go-${shortcut.to}`,
        group: 'Go to',
        label: shortcut.label,
        hint: `G ${shortcut.key.toUpperCase()}`,
        run: () => navigate(shortcut.to),
      })),
      ...projects.map((project) => ({
        id: `project-${project.id}`,
        group: 'Projects',
        label: project.name,
        run: () => navigate(`/project/${project.id}`),
      })),
    ].filter((item) => !q || item.label.toLowerCase().includes(q))

    const found = q
      ? searchTasks(tasks, { ...DEFAULT_FILTERS, query }, tagsByTask)
          .slice(0, MAX_TASK_RESULTS)
          .map<Item>((task) => ({
            id: `task-${task.id}`,
            group: 'Tasks',
            label: task.title,
            hint: formatDue(task) ?? undefined,
            run: () => openEdit(task),
          }))
      : []

    return [...commands, ...found]
  }, [query, tasks, projects, tagsByTask, navigate, openNew, openEdit, openNewProject])

  const active = Math.min(index, items.length - 1)

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  function choose(item: Item | undefined) {
    if (!item) return
    onClose()
    item.run()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIndex(Math.min(active + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIndex(Math.max(active - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(items[active])
    }
  }

  return (
    <div>
      <input
        autoFocus
        role="combobox"
        aria-label="Quick find"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={items.length > 0 ? `${listId}-${active}` : undefined}
        value={query}
        placeholder="Type a page, project or task…"
        className={cn(fieldBase, 'h-10 w-full')}
        onChange={(event) => {
          setQuery(event.target.value)
          setIndex(0)
        }}
        onKeyDown={handleKeyDown}
      />

      {items.length === 0 ? (
        <p className="mt-4 px-1 text-sm text-ink-muted">Nothing matches “{query.trim()}”.</p>
      ) : (
        <ul id={listId} role="listbox" aria-label="Results" className="mt-3 max-h-72 overflow-y-auto">
          {items.map((item, position) => (
            <li key={item.id} role="presentation">
              {(position === 0 || items[position - 1].group !== item.group) && (
                <p className="px-2 pb-1 pt-3 text-xs font-medium uppercase tracking-wider text-ink-faint">{item.group}</p>
              )}
              <div
                id={`${listId}-${position}`}
                role="option"
                aria-selected={position === active}
                onMouseMove={() => setIndex(position)}
                onClick={() => choose(item)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-control px-2 py-2 text-sm',
                  position === active ? 'bg-sunken' : '',
                )}
              >
                <span className="truncate">{item.label}</span>
                {item.hint && <span className="shrink-0 text-[13px] text-ink-faint">{item.hint}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Quick find">
      <PaletteBody onClose={onClose} />
    </Dialog>
  )
}
