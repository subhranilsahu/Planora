import { differenceInCalendarDays, format, isValid, parse, startOfDay } from 'date-fns'
import type { Task } from '@/types/database'

/**
 * Date helpers for due dates.
 *
 * A task's `due_at` is a full timestamp. When `due_has_time` is false the
 * timestamp is local midnight and only the day matters ("due Friday"); when
 * true the clock time matters too ("due Friday 5pm"). Everything is compared
 * by local calendar day, so the day boundaries match what the user sees.
 */

type Due = Pick<Task, 'due_at'>

export const startOfToday = () => startOfDay(new Date())

export function dueDate(task: Due): Date | null {
  if (!task.due_at) return null
  const date = new Date(task.due_at)
  return isValid(date) ? date : null
}

/** The calendar day a task is due, at local midnight. */
export function dueDay(task: Due): Date | null {
  const date = dueDate(task)
  return date ? startOfDay(date) : null
}

export function isOverdue(task: Due, today = startOfToday()): boolean {
  const day = dueDay(task)
  return day !== null && day < today
}

export function formatTime(date: Date): string {
  return format(date, 'p')
}

/** "Today", "Tomorrow", "Yesterday", otherwise "Fri 5 Dec" (year added when it is not this year). */
export function relativeDay(date: Date, today = startOfToday()): string {
  const diff = differenceInCalendarDays(date, today)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return format(date, date.getFullYear() === today.getFullYear() ? 'EEE d MMM' : 'd MMM yyyy')
}

export function formatDue(task: Due & Pick<Task, 'due_has_time'>): string | null {
  const date = dueDate(task)
  if (!date) return null
  const day = relativeDay(date)
  return task.due_has_time ? `${day} · ${formatTime(date)}` : day
}

/** Heading for a group of upcoming tasks: "Tomorrow · Tue 2 Dec" or "Friday, 5 December". */
export function dayHeading(date: Date, today = startOfToday()): string {
  if (differenceInCalendarDays(date, today) === 1) return `Tomorrow · ${format(date, 'EEE d MMM')}`
  return format(date, 'EEEE, d MMMM')
}

/** Move a task to another calendar day, keeping its time of day if it has one. */
export function rescheduleTo(task: Due & Pick<Task, 'due_has_time'>, day: Date): { due_at: string; due_has_time: boolean } {
  const current = dueDate(task)
  const target = startOfDay(day)
  if (task.due_has_time && current) {
    target.setHours(current.getHours(), current.getMinutes(), 0, 0)
    return { due_at: target.toISOString(), due_has_time: true }
  }
  return { due_at: target.toISOString(), due_has_time: false }
}

/* ---- Conversions for <input type="date"> and <input type="time"> ---- */

export const toDateInput = (date: Date) => format(date, 'yyyy-MM-dd')
export const toTimeInput = (date: Date) => format(date, 'HH:mm')

export function fromInputs(
  dateValue: string,
  timeValue: string,
): { due_at: string | null; due_has_time: boolean } {
  if (!dateValue) return { due_at: null, due_has_time: false }

  const day = parse(dateValue, 'yyyy-MM-dd', new Date())
  if (!isValid(day)) return { due_at: null, due_has_time: false }

  if (timeValue) {
    const withTime = parse(timeValue, 'HH:mm', day)
    if (isValid(withTime)) return { due_at: withTime.toISOString(), due_has_time: true }
  }
  return { due_at: startOfDay(day).toISOString(), due_has_time: false }
}
