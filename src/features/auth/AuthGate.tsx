import { Navigate, Outlet } from 'react-router'
import { Spinner } from '@/components/ui'
import { useAuth } from './AuthProvider'

function FullScreenSpinner() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <Spinner className="size-6 text-ink-faint" />
      <span className="sr-only">Loading</span>
    </div>
  )
}

/** Route guard for the app: signed-out visitors are sent to the login page. */
export function RequireAuth() {
  const { state } = useAuth()
  if (state.status === 'loading') return <FullScreenSpinner />
  if (state.status === 'signedOut') return <Navigate to="/login" replace />
  return <Outlet />
}

/** Route guard for login and signup: people who are already signed in go straight to the app. */
export function GuestOnly() {
  const { state } = useAuth()
  if (state.status === 'loading') return <FullScreenSpinner />
  if (state.status === 'signedIn') return <Navigate to="/inbox" replace />
  return <Outlet />
}
