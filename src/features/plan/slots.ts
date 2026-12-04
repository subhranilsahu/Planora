import { isSameDay } from 'date-fns'
import { dueDate, dueDay } from '@/lib/dates'
import type { Task } from '@/types/database'

/** The timeline always shows at least these hours, and grows if a task sits outside them. */
export const START_HOUR = 6
export const END_HOUR = 22
export const SLOT_MINUTES = 30

export const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes()
/** The start (in minutes after midnight) of the half hour a time falls in. */
export const slotOf = (minutes: number) => Math.floor(minutes / SLOT_MINUTES) * SLOT_MINUTES

/** Open tasks that have a clock time on `day`, grouped by half hour, plus the hour range to draw. */
export function planDay(tasks: Task[], day: Date) {
  const bySlot = new Map<number, Task[]>()
  let first = START_HOUR
  let last = END_HOUR
  let planned = 0

  for (const task of tasks) {
    const due = dueDate(task)
    const taskDay = dueDay(task)
    if (task.completed_at || !due || !taskDay || !task.due_has_time || !isSameDay(taskDay, day)) continue
    planned += 1
    first = Math.min(first, due.getHours())
    last = Math.max(last, due.getHours())
    const key = slotOf(minutesOf(due))
    bySlot.set(key, [...(bySlot.get(key) ?? []), task])
  }
  for (const list of bySlot.values()) {
    list.sort((a, b) => minutesOf(dueDate(a) ?? day) - minutesOf(dueDate(b) ?? day))
  }
  return { bySlot, first, last, planned }
}

/** Open tasks waiting for a time: untimed ones due that day, ones with no date, and (for today) overdue ones. */
export function tasksToSchedule(tasks: Task[], day: Date, today: Date): Task[] {
  return tasks.filter((task) => {
    if (task.completed_at) return false
    if (task.due_has_time && task.due_at) return false
    const taskDay = dueDay(task)
    if (!taskDay) return true
    return isSameDay(taskDay, day) || (isSameDay(day, today) && taskDay < today)
  })
}
