import { dueDate, dueDay, startOfToday } from '@/lib/dates'
import type { Task, TaskPriority } from '@/types/database'

/**
 * Pure functions that turn the flat task list into what each view shows.
 * Keeping them separate from React makes them easy to test and to reuse
 * when the data comes from Supabase.
 */

const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2, none: 3 }

const ms = (iso: string) => new Date(iso).getTime()
const dueMs = (task: Task) => dueDate(task)?.getTime() ?? 0

/** Highest priority first, then earliest due time, then oldest. */
function byPriorityThenTime(a: Task, b: Task): number {
  return priorityRank[a.priority] - priorityRank[b.priority] || dueMs(a) - dueMs(b) || ms(a.created_at) - ms(b.created_at)
}

const isOpen = (task: Task) => task.completed_at === null

/** Inbox: open tasks that are not in a project, newest first. */
export function inboxTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((task) => isOpen(task) && task.project_id === null)
    .sort((a, b) => ms(b.created_at) - ms(a.created_at))
}

/** Today: overdue tasks (oldest first) and tasks due today. */
export function todayTasks(tasks: Task[], today = startOfToday()): { overdue: Task[]; dueToday: Task[] } {
  const overdue: Task[] = []
  const dueToday: Task[] = []

  for (const task of tasks) {
    if (!isOpen(task)) continue
    const day = dueDay(task)
    if (!day) continue
    if (day < today) overdue.push(task)
    else if (day.getTime() === today.getTime()) dueToday.push(task)
  }

  overdue.sort((a, b) => dueMs(a) - dueMs(b) || priorityRank[a.priority] - priorityRank[b.priority])
  dueToday.sort(byPriorityThenTime)
  return { overdue, dueToday }
}

/** Upcoming: open tasks due after today, grouped by day, earliest day first. */
export function upcomingGroups(tasks: Task[], today = startOfToday()): Array<{ date: Date; tasks: Task[] }> {
  const groups = new Map<number, Task[]>()

  for (const task of tasks) {
    if (!isOpen(task)) continue
    const day = dueDay(task)
    if (!day || day <= today) continue
    const key = day.getTime()
    const list = groups.get(key)
    if (list) list.push(task)
    else groups.set(key, [task])
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, list]) => ({ date: new Date(key), tasks: list.sort(byPriorityThenTime) }))
}

/** Completed: most recently finished first. */
export function completedTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((task) => task.completed_at !== null)
    .sort((a, b) => ms(b.completed_at ?? '') - ms(a.completed_at ?? ''))
}

/** Numbers shown next to sidebar links. */
export function taskCounts(tasks: Task[]): { inbox: number; today: number } {
  const { overdue, dueToday } = todayTasks(tasks)
  return { inbox: inboxTasks(tasks).length, today: overdue.length + dueToday.length }
}

/** A project's open tasks, newest first. */
export function projectTasks(tasks: Task[], projectId: string): Task[] {
  return tasks
    .filter((task) => isOpen(task) && task.project_id === projectId)
    .sort((a, b) => ms(b.created_at) - ms(a.created_at))
}

/** A project's finished tasks, most recently finished first. */
export function projectDoneTasks(tasks: Task[], projectId: string): Task[] {
  return completedTasks(tasks).filter((task) => task.project_id === projectId)
}

/** How many open tasks each project has, keyed by project id. */
export function openCountsByProject(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const task of tasks) {
    if (!isOpen(task) || task.project_id === null) continue
    counts.set(task.project_id, (counts.get(task.project_id) ?? 0) + 1)
  }
  return counts
}
