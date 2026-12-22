import { Suspense } from 'react'
import { Navigate, Outlet } from 'react-router'
import { AppSkeleton } from '@/components/layout/PageSkeleton'
import { useAuth } from './AuthProvider'

/** Route guard for the app: signed-out visitors are sent to the login page. */
export function RequireAuth() {
  const { state } = useAuth()
  if (state.status === 'loading') return <AppSkeleton />
  if (state.status === 'signedOut') return <Navigate to="/login" replace />
  return (
    <Suspense fallback={<AppSkeleton />}>
      <Outlet />
    </Suspense>
  )
}

/** Route guard for login and signup: people who are already signed in go straight to the app. */
export function GuestOnly() {
  const { state } = useAuth()
  if (state.status === 'loading') return <AppSkeleton />
  if (state.status === 'signedIn') return <Navigate to="/inbox" replace />
  return (
    <Suspense fallback={null}>
      <Outlet />
    </Suspense>
  )
}
