import * as z from 'zod/mini'
import { supabase } from '@/lib/supabase'

/**
 * Phases 2 and 3 kept tasks in this browser's localStorage. This moves them
 * into the user's cloud account once, so nothing made earlier is lost.
 */

const storageKey = (userId: string) => `planora.tasks.v1.${userId}`

const localTaskSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  project_id: z.nullable(z.string()),
  title: z.string(),
  description: z.string(),
  priority: z.enum(['none', 'low', 'medium', 'high']),
  due_at: z.nullable(z.string()),
  due_has_time: z.boolean(),
  completed_at: z.nullable(z.string()),
  position: z.number(),
  recurrence_rule: z.nullable(z.string()),
  created_at: z.string(),
  updated_at: z.string(),
})

/**
 * Uploads any tasks saved in this browser for `userId`, then clears them locally.
 * Safe to run twice: rows are matched by id, so nothing is duplicated.
 * Returns how many tasks were moved. Throws if the upload fails (local data is kept).
 */
export async function importLocalTasks(userId: string): Promise<number> {
  const key = storageKey(userId)

  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return 0
  }
  if (!raw) return 0

  let tasks: z.infer<typeof localTaskSchema>[]
  try {
    const parsed = z.array(localTaskSchema).safeParse(JSON.parse(raw))
    if (!parsed.success) return 0 // Unreadable: leave it untouched rather than risk losing it.
    tasks = parsed.data
  } catch {
    return 0
  }

  if (tasks.length > 0) {
    const rows = tasks.map((task) => ({ ...task, user_id: userId }))
    const { error } = await supabase.from('tasks').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  try {
    localStorage.removeItem(key)
  } catch {
    // The tasks are safely in the cloud; a leftover local copy is harmless (re-import is idempotent).
  }
  return tasks.length
}
