import type { Tag, Task } from '@/types/database'

let counter = 0

/** A task with sensible defaults. Override only what a test cares about. */
export function makeTask(overrides: Partial<Task> = {}): Task {
  counter += 1
  const created = new Date(2026, 0, counter).toISOString()
  return {
    id: `task-${counter}`,
    user_id: 'user-1',
    project_id: null,
    title: `Task ${counter}`,
    description: '',
    priority: 'none',
    due_at: null,
    due_has_time: false,
    completed_at: null,
    position: 0,
    recurrence_rule: null,
    remind_minutes: null,
    created_at: created,
    updated_at: created,
    ...overrides,
  }
}

export function makeTag(id: string, name: string): Tag {
  return { id, user_id: 'user-1', name, created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z' }
}

/** A local-time ISO string (month is 1-12), so tests do not depend on the machine's timezone. */
export const local = (year: number, month: number, day: number, hour = 0, minute = 0) =>
  new Date(year, month - 1, day, hour, minute).toISOString()

/** Local midnight of the given day. */
export const day = (year: number, month: number, date: number) => new Date(year, month - 1, date)
