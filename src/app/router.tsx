import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { GuestOnly, RequireAuth } from '@/features/auth/AuthGate'
import { LoginPage } from '@/features/auth/LoginPage'
import { CalendarView } from '@/features/calendar/CalendarView'
import { DashboardView } from '@/features/dashboard/DashboardView'
import { SearchView } from '@/features/search/SearchView'
import { SignupPage } from '@/features/auth/SignupPage'
import { TagsView } from '@/features/tags/TagsView'
import { CompletedView } from '@/features/views/CompletedView'
import { InboxView } from '@/features/views/InboxView'
import { NotFoundView } from '@/features/views/NotFoundView'
import { ProjectView } from '@/features/views/ProjectView'
import { TodayView } from '@/features/views/TodayView'
import { UpcomingView } from '@/features/views/UpcomingView'

/** Route table. Later phases add project pages, search and the dashboard. */
const routes: RouteObject[] = [
  // Login and signup: only for people who are signed out.
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
    ],
  },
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
