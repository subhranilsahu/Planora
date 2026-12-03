import { useEffect, useRef } from 'react'
import { useToast } from '@/components/ui'
import { formatDue } from '@/lib/dates'
import { useTasks } from '@/features/tasks/TasksProvider'
import { notificationPermission } from './reminders'

const STORAGE_KEY = 'planora:reminders-fired'
const CHECK_EVERY_MS = 15_000
/** A reminder that is more than this late (app was closed) is skipped instead of popping up hours later. */
const MAX_LATE_MS = 2 * 60 * 60 * 1000
const KEEP_FIRED_MS = 7 * 24 * 60 * 60 * 1000

type Fired = Record<string, number>

function loadFired(): Fired {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Fired) : {}
  } catch {
    return {}
  }
}

function saveFired(fired: Fired) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fired))
  } catch {
    // Storage can be unavailable; worst case a reminder shows twice after a reload.
  }
}

/**
 * Checks open tasks every few seconds and fires reminders that are due: a
 * toast inside the app, plus a system notification when the tab is in the
 * background and the person allowed notifications.
 */
export function useReminders() {
  const { tasks } = useTasks()
  const { show } = useToast()
  const tasksRef = useRef(tasks)
  tasksRef.current = tasks

  useEffect(() => {
    const fired = loadFired()

    function check() {
      const now = Date.now()
      let changed = false

      for (const task of tasksRef.current) {
        if (task.completed_at || !task.due_at || !task.due_has_time || typeof task.remind_minutes !== 'number') continue
        const due = new Date(task.due_at).getTime()
        const fireAt = due - task.remind_minutes * 60_000
        if (now < fireAt) continue

        const key = `${task.id}:${task.due_at}:${task.remind_minutes}`
        if (fired[key]) continue
        fired[key] = now
        changed = true
        if (now - fireAt > MAX_LATE_MS) continue // too stale to be useful

        const body = formatDue(task) ?? ''
        show(`Reminder: ${task.title} (${body})`)
        if (document.hidden && notificationPermission() === 'granted') {
          try {
            new Notification(task.title, { body, tag: key })
          } catch {
            // Some browsers only allow notifications from a service worker; the toast still shows.
          }
        }
      }

      for (const key of Object.keys(fired)) {
        if (now - fired[key] > KEEP_FIRED_MS) {
          delete fired[key]
          changed = true
        }
      }
      if (changed) saveFired(fired)
    }

    check()
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [show])
}
