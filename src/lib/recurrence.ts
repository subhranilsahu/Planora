import { addDays, addMonths, addWeeks, addYears, isWeekend, startOfDay } from 'date-fns'
import { dueDate, startOfToday } from '@/lib/dates'
import type { Task } from '@/types/database'

/**
 * Repeating tasks. The rule is stored in `recurrence_rule` as a small subset of
 * iCalendar RRULE text, so it stays compatible with standard tools.
 */

export const RECURRENCE_OPTIONS = [
  { value: '', label: 'Does not repeat' },
  { value: 'FREQ=DAILY', label: 'Every day' },
  { value: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', label: 'Every weekday' },
  { value: 'FREQ=WEEKLY', label: 'Every week' },
  { value: 'FREQ=MONTHLY', label: 'Every month' },
  { value: 'FREQ=YEARLY', label: 'Every year' },
] as const

export const recurrenceLabel = (rule: string | null): string | null =>
  RECURRENCE_OPTIONS.find((option) => option.value === rule && option.value !== '')?.label ?? null

/** The date after `date` for one step of the rule, or null if the rule is not one we know. */
function step(date: Date, rule: string, count: number): Date | null {
  switch (rule) {
    case 'FREQ=DAILY':
      return addDays(date, count)
    case 'FREQ=WEEKLY':
      return addWeeks(date, count)
    case 'FREQ=MONTHLY':
      return addMonths(date, count) // from the original date, so the 31st is not stuck on the 28th
    case 'FREQ=YEARLY':
      return addYears(date, count)
    case 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR': {
      let next = date
      for (let i = 0; i < count; i += 1) {
        do next = addDays(next, 1)
        while (isWeekend(next))
      }
      return next
    }
    default:
      return null
  }
}

/**
 * The next due date for a repeating task: the first occurrence that is after
 * both the current due date and today, keeping the time of day. Returns null
 * if the task does not repeat or has no due date.
 */
export function nextOccurrence(task: Task, today = startOfToday()): { due_at: string; due_has_time: boolean } | null {
  const rule = task.recurrence_rule
  const due = dueDate(task)
  if (!rule || !due) return null

  for (let count = 1; count <= 1000; count += 1) {
    const next = step(due, rule, count)
    if (!next) return null
    if (startOfDay(next) > today) return { due_at: next.toISOString(), due_has_time: task.due_has_time }
  }
  return null
}
