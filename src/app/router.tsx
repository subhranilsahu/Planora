import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { GuestOnly, RequireAuth } from '@/features/auth/AuthGate'
import { CompletedView } from '@/features/views/CompletedView'
import { InboxView } from '@/features/views/InboxView'
import { NotFoundView } from '@/features/views/NotFoundView'
import { ProjectView } from '@/features/views/ProjectView'
import { TodayView } from '@/features/views/TodayView'
import { UpcomingView } from '@/features/views/UpcomingView'

// Signed-out visitors download only the auth screens, signed-in people only the app.
const loadShell = () => import('@/components/layout/AppShell')
const loadLogin = () => import('@/features/auth/LoginPage')
const loadCalendar = () => import('@/features/calendar/CalendarView')
const loadDashboard = () => import('@/features/dashboard/DashboardView')
const loadPlan = () => import('@/features/plan/PlanView')
const loadSearch = () => import('@/features/search/SearchView')
const loadTags = () => import('@/features/tags/TagsView')

const AppShell = lazy(() => loadShell().then((m) => ({ default: m.AppShell })))
const LoginPage = lazy(() => loadLogin().then((m) => ({ default: m.LoginPage })))
const SignupPage = lazy(() => import('@/features/auth/SignupPage').then((m) => ({ default: m.SignupPage })))
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const CalendarView = lazy(() => loadCalendar().then((m) => ({ default: m.CalendarView })))
const DashboardView = lazy(() => loadDashboard().then((m) => ({ default: m.DashboardView })))
const PlanView = lazy(() => loadPlan().then((m) => ({ default: m.PlanView })))
const SearchView = lazy(() => loadSearch().then((m) => ({ default: m.SearchView })))
const TagsView = lazy(() => loadTags().then((m) => ({ default: m.TagsView })))

/**
 * Starts the right download before React has worked out who is signed in, so splitting
 * the code never adds a wait. Only a hint: a wrong guess costs one small extra file.
 */
function warmUp() {
  let hasSession = false
  try {
    hasSession = Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key))
  } catch {
    // Storage blocked: treat as signed out.
  }
  const ignore = () => {} // A failed hint is retried by the real navigation.
  if (!hasSession) {
    void loadLogin().catch(ignore)
    return
  }
  void loadShell().catch(ignore)
  if (/^\/(dashboard)?$/.test(window.location.pathname)) void loadDashboard().catch(ignore)

  // Once things are quiet, fetch the remaining pages so switching between them is instant.
  window.setTimeout(() => {
    for (const load of [loadDashboard, loadCalendar, loadPlan, loadSearch, loadTags]) void load().catch(ignore)
  }, 3000)
}
warmUp()

/** Route table. */
const routes: RouteObject[] = [
  // Login and signup: only for people who are signed out.
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // The emailed reset link signs the person in, so this page must be open to signed-in visitors too.
  { path: '/reset-password', element: <Suspense fallback={null}><ResetPasswordPage /></Suspense> },
  // The app itself: only for signed-in people.
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardView /> },
          { path: 'calendar', element: <CalendarView /> },
          { path: 'inbox', element: <InboxView /> },
          { path: 'today', element: <TodayView /> },
          { path: 'plan', element: <PlanView /> },
          { path: 'upcoming', element: <UpcomingView /> },
          { path: 'completed', element: <CompletedView /> },
          { path: 'search', element: <SearchView /> },
          { path: 'tags', element: <TagsView /> },
          { path: 'project/:projectId', element: <ProjectView /> },
          { path: '*', element: <NotFoundView /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
