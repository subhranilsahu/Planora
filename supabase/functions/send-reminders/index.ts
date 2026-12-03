// @ts-nocheck  (this file runs on Supabase's Deno runtime, not in the Vite app, so VS Code's Node/TypeScript checker cannot understand `Deno` or `npm:` imports)
// Supabase Edge Function (Deno): sends background push reminders.
//
// A scheduler calls this every minute. For every open task that has a due
// time, it pushes a notification 2 hours, 1 hour and 30 minutes before the
// task is due, to every device that person enabled notifications on.
//
// Required secrets (see supabase/PUSH_SETUP.md):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase itself.

import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const OFFSETS_MINUTES = [120, 60, 30]
/** A reminder whose time passed longer ago than this is skipped (e.g. a task created with 10 minutes left). */
const GRACE_MINUTES = 5

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

function label(minutes: number) {
  if (minutes === 120) return '2 hours'
  if (minutes === 60) return '1 hour'
  return `${minutes} minutes`
}

Deno.serve(async (request) => {
  // Only the scheduler (which knows the shared secret) may trigger a run.
  if (request.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) {
    return new Response('Forbidden', { status: 403 })
  }

  const now = Date.now()
  const maxOffset = Math.max(...OFFSETS_MINUTES)

  const { data: tasks, error } = await supabase
    .from('tasks')
    .select('id, user_id, title, due_at')
    .is('completed_at', null)
    .eq('due_has_time', true)
    .gt('due_at', new Date(now).toISOString())
    .lte('due_at', new Date(now + maxOffset * 60_000).toISOString())

  if (error) return new Response(error.message, { status: 500 })

  let sent = 0

  for (const task of tasks ?? []) {
    const due = new Date(task.due_at as string).getTime()

    for (const offset of OFFSETS_MINUTES) {
      const fireAt = due - offset * 60_000
      const lateBy = now - fireAt
      if (lateBy < 0 || lateBy > GRACE_MINUTES * 60_000) continue

      // Claim this reminder first; if it already exists another run sent it.
      const { error: claimError } = await supabase
        .from('sent_reminders')
        .insert({ task_id: task.id, due_at: task.due_at, offset_minutes: offset })
      if (claimError) continue

      const { data: subscriptions } = await supabase
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth')
        .eq('user_id', task.user_id)

      const payload = JSON.stringify({
        title: task.title,
        body: `Due in ${label(offset)}`,
        tag: `${task.id}:${offset}`,
        url: '/today',
      })

      for (const sub of subscriptions ?? []) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload,
          )
          sent++
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode
          // 404/410 means the device unsubscribed; forget it.
          if (status === 404 || status === 410) {
            await supabase.from('push_subscriptions').delete().eq('id', sub.id)
          }
        }
      }
    }
  }

  return Response.json({ checked: tasks?.length ?? 0, sent })
})
