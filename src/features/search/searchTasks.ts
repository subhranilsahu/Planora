import { addDays } from 'date-fns'
import { dueDay, startOfToday } from '@/lib/dates'
import type { Tag, Task } from '@/types/database'

/**
 * Search, filter and sort tasks. Pure functions, so the logic is easy to test
 * and does not care whether tasks came from localStorage or Supabase.
 */

export const STATUS_OPTIONS = ['open', 'done', 'all'] as const
export const PRIORITY_OPTIONS = ['any', 'high', 'medium', 'low', 'none'] as const
export const DUE_OPTIONS = ['any', 'overdue', 'today', 'week', 'none'] as const
export const SORT_OPTIONS = ['relevance', 'newest', 'due', 'priority'] as const

export type StatusFilter = (typeof STATUS_OPTIONS)[number]
export type PriorityFilter = (typeof PRIORITY_OPTIONS)[number]
export type DueFilter = (typeof DUE_OPTIONS)[number]
export type SortOption = (typeof SORT_OPTIONS)[number]

export type SearchFilters = {
  query: string
  status: StatusFilter
  priority: PriorityFilter
  /** 'any', 'inbox' (no project), or a project id. */
  project: string
  /** 'any' or a tag id. */
  tag: string
  due: DueFilter
  sort: SortOption
}

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  status: 'open',
  priority: 'any',
  project: 'any',
  tag: 'any',
  due: 'any',
  sort: 'relevance',
}

/** True when anything other than the sort order differs from the defaults. */
export function hasActiveFilters(filters: SearchFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.priority !== DEFAULT_FILTERS.priority ||
    filters.project !== DEFAULT_FILTERS.project ||
    filters.tag !== DEFAULT_FILTERS.tag ||
    filters.due !== DEFAULT_FILTERS.due
  )
}

/* ---- Reading and writing the URL (?q=...&priority=high), so filters survive refresh and Back ---- */

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

export function filtersFromParams(params: URLSearchParams): SearchFilters {
  return {
    query: params.get('q') ?? '',
    status: pick(params.get('status'), STATUS_OPTIONS, DEFAULT_FILTERS.status),
    priority: pick(params.get('priority'), PRIORITY_OPTIONS, DEFAULT_FILTERS.priority),
    project: params.get('project') ?? DEFAULT_FILTERS.project,
    tag: params.get('tag') ?? DEFAULT_FILTERS.tag,
    due: pick(params.get('due'), DUE_OPTIONS, DEFAULT_FILTERS.due),
    sort: pick(params.get('sort'), SORT_OPTIONS, DEFAULT_FILTERS.sort),
  }
}

/** Only values that differ from the defaults are written, which keeps the URL short. */
export function filtersToParams(filters: SearchFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.query.trim()) params.set('q', filters.query)
  if (filters.status !== DEFAULT_FILTERS.status) params.set('status', filters.status)
  if (filters.priority !== DEFAULT_FILTERS.priority) params.set('priority', filters.priority)
  if (filters.project !== DEFAULT_FILTERS.project) params.set('project', filters.project)
  if (filters.tag !== DEFAULT_FILTERS.tag) params.set('tag', filters.tag)
  if (filters.due !== DEFAULT_FILTERS.due) params.set('due', filters.due)
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort)
  return params
}

/* ---- Matching and sorting ---- */

const priorityRank: Record<Task['priority'], number> = { high: 0, medium: 1, low: 2, none: 3 }
const ms = (iso: string) => new Date(iso).getTime()

function matchesDue(task: Task, due: DueFilter, today: Date): boolean {
  const day = dueDay(task)
  switch (due) {
    case 'any':
      return true
    case 'none':
      return day === null
    case 'overdue':
      return task.completed_at === null && day !== null && day < today
    case 'today':
      return day !== null && day.getTime() === today.getTime()
    case 'week':
      return day !== null && day >= today && day < addDays(today, 7)
  }
}

/** Earliest due day first; tasks without a due date go last. */
function compareDue(a: Task, b: Task): number {
  const da = dueDay(a)?.getTime()
  const db = dueDay(b)?.getTime()
  if (da === db) return 0
  if (da === undefined) return 1
  if (db === undefined) return -1
  return da - db
}

/**
 * Every word in the query must appear in the title, the notes or a tag name. Title
 * matches rank above note matches when sorting by "best match".
 */
export function searchTasks(
  tasks: Task[],
  filters: SearchFilters,
  tagsByTask: Map<string, Tag[]> = new Map(),
  today = startOfToday(),
): Task[] {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches: Array<{ task: Task; score: number }> = []

  for (const task of tasks) {
    if (filters.status === 'open' && task.completed_at !== null) continue
    if (filters.status === 'done' && task.completed_at === null) continue
    if (filters.priority !== 'any' && task.priority !== filters.priority) continue
    if (filters.project === 'inbox' && task.project_id !== null) continue
    if (filters.project !== 'any' && filters.project !== 'inbox' && task.project_id !== filters.project) continue
    if (!matchesDue(task, filters.due, today)) continue

    const taskTags = tagsByTask.get(task.id) ?? []
    if (filters.tag !== 'any' && !taskTags.some((tag) => tag.id === filters.tag)) continue

    const title = task.title.toLowerCase()
    const notes = task.description.toLowerCase()
    let score = 0
    let matchesAll = true
    for (const word of words) {
      if (title.includes(word)) score += 2
      else if (notes.includes(word)) score += 1
      else if (taskTags.some((tag) => tag.name.toLowerCase().includes(word))) score += 1
      else {
        matchesAll = false
        break
      }
    }
    if (matchesAll) matches.push({ task, score })
  }

  // "Best match" with nothing typed has nothing to rank by, so it falls back to newest first.
  const sort = filters.sort === 'relevance' && words.length === 0 ? 'newest' : filters.sort

  matches.sort((a, b) => {
    const newestFirst = ms(b.task.created_at) - ms(a.task.created_at)
    switch (sort) {
      case 'relevance':
        return b.score - a.score || newestFirst
      case 'newest':
        return newestFirst
      case 'due':
        return compareDue(a.task, b.task) || newestFirst
      case 'priority':
        return priorityRank[a.task.priority] - priorityRank[b.task.priority] || compareDue(a.task, b.task) || newestFirst
    }
  })

  return matches.map((match) => match.task)
}
