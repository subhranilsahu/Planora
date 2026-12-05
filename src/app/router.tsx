import { lazy } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { GuestOnly, RequireAuth } from '@/features/auth/AuthGate'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { CompletedView } from '@/features/views/CompletedView'
import { InboxView } from '@/features/views/InboxView'
import { NotFoundView } from '@/features/views/NotFoundView'
import { ProjectView } from '@/features/views/ProjectView'
import { TodayView } from '@/features/views/TodayView'
import { UpcomingView } from '@/features/views/UpcomingView'

// The heavier pages load on demand, so the first screen downloads less code.
const CalendarView = lazy(() => import('@/features/calendar/CalendarView').then((m) => ({ default: m.CalendarView })))
const DashboardView = lazy(() =>
  import('@/features/dashboard/DashboardView').then((m) => ({ default: m.DashboardView })),
)
const PlanView = lazy(() => import('@/features/plan/PlanView').then((m) => ({ default: m.PlanView })))
const SearchView = lazy(() => import('@/features/search/SearchView').then((m) => ({ default: m.SearchView })))
const TagsView = lazy(() => import('@/features/tags/TagsView').then((m) => ({ default: m.TagsView })))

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
  { path: '/reset-password', element: <ResetPasswordPage /> },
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
