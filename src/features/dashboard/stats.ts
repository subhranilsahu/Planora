import { addDays, differenceInCalendarDays, startOfDay, subDays } from 'date-fns'
import { dueDay, startOfToday } from '@/lib/dates'
import type { Task, TaskPriority } from '@/types/database'

/** Pure statistics for the dashboard. All days are local calendar days. */

const completedDay = (task: Task): Date | null => (task.completed_at ? startOfDay(new Date(task.completed_at)) : null)

export type DailyProgress = {
  done: number
  remaining: number
  /** 0 to 1. Zero when there was nothing to do today. */
  ratio: number
}

/** Done today versus what is still open and due today or overdue. */
export function dailyProgress(tasks: Task[], today = startOfToday()): DailyProgress {
  let done = 0
  let remaining = 0
  for (const task of tasks) {
    if (task.completed_at) {
      if (completedDay(task)?.getTime() === today.getTime()) done += 1
      continue
    }
    const day = dueDay(task)
    if (day && day <= today) remaining += 1
  }
  const total = done + remaining
  return { done, remaining, ratio: total === 0 ? 0 : done / total }
}

export type DayCount = { date: Date; count: number }

/** Tasks completed on each of the last `days` days, oldest first, ending today. */
export function completedPerDay(tasks: Task[], days = 7, today = startOfToday()): DayCount[] {
  const counts = new Map<number, number>()
  for (const task of tasks) {
    const day = completedDay(task)
    if (day) counts.set(day.getTime(), (counts.get(day.getTime()) ?? 0) + 1)
  }
  return Array.from({ length: days }, (_, index) => {
    const date = subDays(today, days - 1 - index)
    return { date, count: counts.get(date.getTime()) ?? 0 }
  })
}

/**
 * Consecutive days with at least one completed task. A streak is still alive
 * if you have not finished anything yet today but did yesterday.
 */
export function currentStreak(tasks: Task[], today = startOfToday()): number {
  const days = new Set<number>()
  for (const task of tasks) {
    const day = completedDay(task)
    if (day) days.add(day.getTime())
  }
  let cursor = days.has(today.getTime()) ? today : subDays(today, 1)
  let streak = 0
  while (days.has(cursor.getTime())) {
    streak += 1
    cursor = subDays(cursor, 1)
  }
  return streak
}

export type OverviewStats = {
  open: number
  overdue: number
  dueThisWeek: number
  completedThisWeek: number
  completedTotal: number
}

export function overviewStats(tasks: Task[], today = startOfToday()): OverviewStats {
  const weekEnd = addDays(today, 7)
  const stats: OverviewStats = { open: 0, overdue: 0, dueThisWeek: 0, completedThisWeek: 0, completedTotal: 0 }
  for (const task of tasks) {
    if (task.completed_at) {
      stats.completedTotal += 1
      const day = completedDay(task)
      if (day && differenceInCalendarDays(today, day) < 7) stats.completedThisWeek += 1
      continue
    }
    stats.open += 1
    const day = dueDay(task)
    if (!day) continue
    if (day < today) stats.overdue += 1
    else if (day <= weekEnd) stats.dueThisWeek += 1
  }
  return stats
}

/** Open tasks by priority. */
export function openByPriority(tasks: Task[]): Record<TaskPriority, number> {
  const counts: Record<TaskPriority, number> = { high: 0, medium: 0, low: 0, none: 0 }
  for (const task of tasks) if (!task.completed_at) counts[task.priority] += 1
  return counts
}
