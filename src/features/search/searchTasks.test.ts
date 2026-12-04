import { describe, expect, it } from 'vitest'
import { day, local, makeTag, makeTask } from '@/test/factories'
import {
  DEFAULT_FILTERS,
  filtersFromParams,
  filtersToParams,
  hasActiveFilters,
  searchTasks,
  type SearchFilters,
} from './searchTasks'

const today = day(2026, 12, 3)
const search = (tasks: ReturnType<typeof makeTask>[], changes: Partial<SearchFilters>, tags = new Map()) =>
  searchTasks(tasks, { ...DEFAULT_FILTERS, ...changes }, tags, today)

describe('searchTasks', () => {
  const milk = makeTask({ title: 'Buy milk' })
  const mom = makeTask({ title: 'Call mom', description: 'ask her to buy flowers' })
  const rent = makeTask({ title: 'Pay rent', completed_at: local(2026, 12, 2) })

  it('hides finished tasks by default and shows only them for "done"', () => {
    expect(search([milk, mom, rent], {})).toEqual(expect.arrayContaining([milk, mom]))
    expect(search([milk, mom, rent], {})).not.toContain(rent)
    expect(search([milk, mom, rent], { status: 'done' })).toEqual([rent])
    expect(search([milk, mom, rent], { status: 'all' })).toHaveLength(3)
  })

  it('requires every word, and ranks title matches above note matches', () => {
    expect(search([mom, milk], { query: 'buy' })).toEqual([milk, mom])
    expect(search([mom, milk], { query: 'buy milk' })).toEqual([milk])
    expect(search([mom, milk], { query: 'nothing here' })).toEqual([])
  })

  it('ignores upper and lower case', () => {
    expect(search([milk], { query: 'BUY' })).toEqual([milk])
  })

  it('matches tag names and filters by tag id', () => {
    const tags = new Map([[milk.id, [makeTag('tag-1', 'errands')]]])
    expect(search([milk, mom], { query: 'errands' }, tags)).toEqual([milk])
    expect(search([milk, mom], { tag: 'tag-1' }, tags)).toEqual([milk])
  })

  it('filters by priority and by project', () => {
    const high = makeTask({ priority: 'high', project_id: 'p1' })
    const low = makeTask({ priority: 'low' })
    expect(search([high, low], { priority: 'high' })).toEqual([high])
    expect(search([high, low], { project: 'p1' })).toEqual([high])
    expect(search([high, low], { project: 'inbox' })).toEqual([low])
  })

  it('filters by due date', () => {
    const overdue = makeTask({ due_at: local(2026, 12, 1) })
    const dueToday = makeTask({ due_at: local(2026, 12, 3, 15) })
    const nextWeek = makeTask({ due_at: local(2026, 12, 8) })
    const later = makeTask({ due_at: local(2026, 12, 30) })
    const none = makeTask()
    const all = [overdue, dueToday, nextWeek, later, none]
    expect(search(all, { due: 'overdue' })).toEqual([overdue])
    expect(search(all, { due: 'today' })).toEqual([dueToday])
    expect(search(all, { due: 'week', sort: 'due' })).toEqual([dueToday, nextWeek])
    expect(search(all, { due: 'none' })).toEqual([none])
  })

  it('sorts by due date with undated tasks last, and by priority', () => {
    const soon = makeTask({ due_at: local(2026, 12, 4), priority: 'low' })
    const later = makeTask({ due_at: local(2026, 12, 9), priority: 'high' })
    const undated = makeTask()
    expect(search([undated, later, soon], { sort: 'due' })).toEqual([soon, later, undated])
    expect(search([soon, undated, later], { sort: 'priority' })[0]).toBe(later)
  })
})

describe('filters and the URL', () => {
  it('round-trips through URL parameters', () => {
    const filters: SearchFilters = { ...DEFAULT_FILTERS, query: 'milk', priority: 'high', due: 'week', sort: 'due' }
    expect(filtersFromParams(filtersToParams(filters))).toEqual(filters)
  })

  it('writes nothing for the defaults', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('falls back to defaults for unknown values', () => {
    const filters = filtersFromParams(new URLSearchParams('priority=bogus&due=never&sort=magic'))
    expect(filters).toEqual(DEFAULT_FILTERS)
  })

  it('knows when a filter is active', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, query: ' ' })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, priority: 'high' })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sort: 'newest' })).toBe(false)
  })
})
