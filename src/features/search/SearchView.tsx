import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { SearchIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, EmptyState, Select } from '@/components/ui'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { useTags } from '@/features/tags/TagsProvider'
import { TaskList } from '@/features/tasks/TaskList'
import { useTasks } from '@/features/tasks/TasksProvider'
import {
  DEFAULT_FILTERS,
  DUE_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  filtersFromParams,
  filtersToParams,
  hasActiveFilters,
  searchTasks,
  type DueFilter,
  type PriorityFilter,
  type SearchFilters,
  type SortOption,
  type StatusFilter,
} from './searchTasks'

const STATUS_LABELS: Record<StatusFilter, string> = { open: 'Open', done: 'Completed', all: 'All' }
const PRIORITY_LABELS: Record<PriorityFilter, string> = {
  any: 'Any priority',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No priority',
}
const DUE_LABELS: Record<DueFilter, string> = {
  any: 'Any time',
  overdue: 'Overdue',
  today: 'Today',
  week: 'Next 7 days',
  none: 'No due date',
}
const SORT_LABELS: Record<SortOption, string> = {
  relevance: 'Best match',
  newest: 'Newest first',
  due: 'Due date',
  priority: 'Priority',
}

export function SearchView() {
  const [params, setParams] = useSearchParams()
  const { tasks } = useTasks()
  const { projects } = useProjects()
  const { tags, tagsByTask } = useTags()

  // Filters live in the URL (?q=…&priority=high), so a refresh or a shared link keeps them.
  const parsed = filtersFromParams(params)
  const projectKnown =
    parsed.project === 'any' || parsed.project === 'inbox' || projects.some((project) => project.id === parsed.project)
  const tagKnown = parsed.tag === 'any' || tags.some((tag) => tag.id === parsed.tag)
  const filters: SearchFilters = {
    ...parsed,
    project: projectKnown ? parsed.project : DEFAULT_FILTERS.project,
    tag: tagKnown ? parsed.tag : DEFAULT_FILTERS.tag,
  }

  // The text box keeps its own state so typing never lags; the URL follows a moment later.
  const [text, setText] = useState(parsed.query)
  useEffect(() => {
    if (text === parsed.query) return
    const timer = window.setTimeout(() => {
      setParams((prev) => filtersToParams({ ...filtersFromParams(prev), query: text }), { replace: true })
    }, 200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  function update(patch: Partial<SearchFilters>) {
    setParams((prev) => filtersToParams({ ...filtersFromParams(prev), ...patch }), { replace: true })
  }

  function clearAll() {
    setText('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const results = searchTasks(tasks, filters, tagsByTask)
  const active = hasActiveFilters(filters) || text.trim() !== ''

  return (
    <>
      <PageHeader
        title="Search"
        subtitle={tasks.length === 0 ? 'No tasks yet' : `${results.length} ${results.length === 1 ? 'task' : 'tasks'}`}
        actions={
          active ? (
            <Button size="sm" variant="ghost" onClick={clearAll}>
              Clear filters
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex items-center gap-3 card-gradient rounded-card border border-line px-4 shadow-card transition-colors duration-150 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
        <SearchIcon className="size-5 shrink-0 text-ink-faint" />
        <input
          autoFocus
          value={text}
          placeholder="Search titles and notes…"
          aria-label="Search tasks"
          enterKeyHint="search"
          onChange={(event) => setText(event.target.value)}
          className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Select
          label="Status"
          value={filters.status}
          onChange={(event) => update({ status: event.target.value as StatusFilter })}
        >
          {STATUS_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </Select>

        <Select
          label="Priority"
          value={filters.priority}
          onChange={(event) => update({ priority: event.target.value as PriorityFilter })}
        >
          {PRIORITY_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {PRIORITY_LABELS[value]}
            </option>
          ))}
        </Select>

        <Select label="Project" value={filters.project} onChange={(event) => update({ project: event.target.value })}>
          <option value="any">Any project</option>
          <option value="inbox">Inbox (no project)</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </Select>

        <Select label="Tag" value={filters.tag} onChange={(event) => update({ tag: event.target.value })}>
          <option value="any">Any tag</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              #{tag.name}
            </option>
          ))}
        </Select>

        <Select label="Due" value={filters.due} onChange={(event) => update({ due: event.target.value as DueFilter })}>
          {DUE_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {DUE_LABELS[value]}
            </option>
          ))}
        </Select>

        <Select
          label="Sort by"
          value={filters.sort}
          onChange={(event) => update({ sort: event.target.value as SortOption })}
        >
          {SORT_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {SORT_LABELS[value]}
            </option>
          ))}
        </Select>

      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<SearchIcon className="size-6" />}
          title={tasks.length === 0 ? 'No tasks yet' : 'No matches'}
          description={
            tasks.length === 0
              ? 'Add a task from your inbox and it will show up here.'
              : 'Try different words, or loosen one of the filters.'
          }
        />
      ) : (
        <TaskList tasks={results} />
      )}
    </>
  )
}
