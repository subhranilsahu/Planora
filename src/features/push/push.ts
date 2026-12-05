import { supabase } from '@/lib/supabase'

/** Public VAPID key (safe in the browser). Without it background reminders are not set up. */
const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim().replace(/^["']|["']$/g, '')

export type PushSupport = 'ready' | 'not-configured' | 'unsupported'

export function pushSupport(): PushSupport {
  if (!VAPID_PUBLIC_KEY) return 'not-configured'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  return 'ready'
}

function keyToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4)
  const raw = atob((base64Url + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

/** Is this browser already subscribed on this device? */
export async function isSubscribed(): Promise<boolean> {
  if (pushSupport() !== 'ready') return false
  const reg = await navigator.serviceWorker.getRegistration('/sw.js')
  return Boolean(await reg?.pushManager.getSubscription())
}

/** Same key, byte for byte? A subscription made with an older key can never receive our pushes. */
function sameKey(existing: ArrayBuffer | null, wanted: Uint8Array): boolean {
  if (!existing) return false
  const bytes = new Uint8Array(existing)
  return bytes.length === wanted.length && bytes.every((value, index) => value === wanted[index])
}

/** A message the person can act on, for each way subscribing tends to fail. */
function subscribeMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'Notifications are blocked. Allow them in the browser or site settings.'
  if (name === 'InvalidAccessError') {
    return 'The reminders key is not valid. Check VITE_VAPID_PUBLIC_KEY (no quotes or spaces), then redeploy.'
  }
  if (name === 'AbortError' || name === 'NetworkError') {
    return "Your browser couldn't reach its push service. In Brave, turn on Settings > Privacy > 'Use Google services for push messaging'. Also avoid private windows, or try Chrome."
  }
  return error instanceof Error ? `Could not turn on reminders: ${error.message}` : 'Could not turn on reminders.'
}

/** Ask permission, subscribe this browser, and store the subscription for the server to use. */
export async function enablePush(): Promise<void> {
  if (!VAPID_PUBLIC_KEY) throw new Error('Background reminders are not configured yet.')

  let wanted: Uint8Array<ArrayBuffer>
  try {
    wanted = keyToBytes(VAPID_PUBLIC_KEY)
  } catch {
    throw new Error('The reminders key is not valid. Check VITE_VAPID_PUBLIC_KEY (no quotes or spaces), then redeploy.')
  }
  // A VAPID public key is an uncompressed P-256 point: 65 bytes starting with 0x04.
  if (wanted.length !== 65 || wanted[0] !== 4) {
    throw new Error('The reminders key is not valid. Check VITE_VAPID_PUBLIC_KEY (no quotes or spaces), then redeploy.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notifications are blocked. Allow them in the browser or site settings.')

  let reg: ServiceWorkerRegistration
  try {
    reg = await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
  } catch {
    throw new Error('Could not start the background service. Reload the page and try again.')
  }

  let subscription: PushSubscription
  try {
    let existing = await reg.pushManager.getSubscription()
    if (existing && !sameKey(existing.options.applicationServerKey, wanted)) {
      await existing.unsubscribe()
      existing = null
    }
    subscription = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted }))
  } catch (error) {
    throw new Error(subscribeMessage(error))
  }

  const json = subscription.toJSON()
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) throw new Error('This browser returned an incomplete subscription.')

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }, { onConflict: 'endpoint' })
  if (error) throw new Error(`Could not save this device for reminders: ${error.message}`)
}

/** Stop background reminders on this device. */
export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration('/sw.js')
  const subscription = await reg?.pushManager.getSubscription()
  if (!subscription) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}
