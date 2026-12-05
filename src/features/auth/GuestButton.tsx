import { useState } from 'react'
import { Button } from '@/components/ui'
import { useAuth } from './AuthProvider'

/** "Continue as guest" under the login and signup forms. On success the route guard moves into the app. */
export function GuestButton() {
  const { signInAsGuest } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()

  async function go() {
    setBusy(true)
    setError(undefined)
    const result = await signInAsGuest()
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
    }
  }

  return (
    <div className="mt-6 grid gap-3">
      <div aria-hidden className="flex items-center gap-3 text-sm text-ink-faint">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      {error && (
        <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="button" variant="secondary" className="w-full" loading={busy} onClick={() => void go()}>
        Continue as guest
      </Button>
      <p className="text-center text-sm text-ink-faint">Guest tasks stay on this device only.</p>
    </div>
  )
}
