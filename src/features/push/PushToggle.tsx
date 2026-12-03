import { useEffect, useState } from 'react'
import { BellIcon } from '@/components/icons'
import { useToast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { disablePush, enablePush, isSubscribed, pushSupport } from './push'

/**
 * Sidebar switch for background reminders (2 h, 1 h and 30 min before a task
 * is due, even when Planora is closed). Hidden where it cannot work, so there
 * is never a button that does nothing.
 */
export function PushToggle() {
  const { show } = useToast()
  const support = pushSupport()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (support !== 'ready') return
    void isSubscribed().then(setOn)
  }, [support])

  if (support !== 'ready') return null

  async function toggle() {
    setBusy(true)
    try {
      if (on) {
        await disablePush()
        setOn(false)
        show('Background reminders are off on this device.')
      } else {
        await enablePush()
        setOn(true)
        show('You will be reminded 2 h, 1 h and 30 min before tasks are due.')
      }
    } catch (error) {
      show(error instanceof Error ? error.message : 'Could not change reminders.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy}
      onClick={() => void toggle()}
      className="flex h-10 w-full items-center gap-3 rounded-control px-3 text-[0.95rem] text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-60"
    >
      <BellIcon />
      <span className="flex-1 text-left">Background reminders</span>
      <span
        aria-hidden
        className={cn('relative h-5 w-9 rounded-full transition-colors duration-200', on ? 'bg-accent' : 'bg-ink/20')}
      >
        <span
          className={cn(
            'absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform duration-200',
            on && 'translate-x-4',
          )}
        />
      </span>
    </button>
  )
}
