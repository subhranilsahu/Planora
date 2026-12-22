import { useLocation } from 'react-router'
import { BrandMark } from './BrandMark'

/**
 * Loading placeholders that copy the real screens: same containers, paddings, card styles and
 * row heights as PageHeader, QuickAdd, TaskList, the dashboard, the calendar and the sidebar,
 * so nothing jumps when the real content arrives. Only the text and icons are grey bones.
 */

/** A grey block that pulses softly. */
function Bone({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-sunken ${className}`} />
}

/** Same box as the real page header (title, subtitle, optional actions). */
function HeaderSkeleton({ actions = false }: { actions?: boolean }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <div className="flex h-[2.8125rem] items-center sm:h-[3.75rem]">
          <Bone className="h-8 w-44 sm:h-10 sm:w-56" />
        </div>
        <div className="mt-1 flex h-7 items-center">
          <Bone className="h-4 w-36" />
        </div>
      </div>
      {actions && (
        <div className="flex shrink-0 gap-1.5 pb-1">
          <Bone className="h-8 w-9" />
          <Bone className="h-8 w-16" />
          <Bone className="h-8 w-9" />
        </div>
      )}
    </header>
  )
}

/** Same box as QuickAdd: a 56px-tall card with a plus and a placeholder line. */
function QuickAddSkeleton() {
  return (
    <div className="card-gradient mb-8 flex h-14 items-center gap-3 rounded-card border border-line px-4 shadow-card">
      <Bone className="size-5 shrink-0 rounded-full" />
      <Bone className="h-4 w-40" />
    </div>
  )
}

/** Same box as TaskList rows: checkbox, title, details line, and the two round action buttons. */
function TaskListSkeleton({ rows = 5 }: { rows?: number }) {
  const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5', 'w-1/2']
  return (
    <ul className="card-gradient overflow-hidden rounded-card border border-line shadow-card">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="border-b border-line last:border-b-0">
          <div className="flex items-start gap-3.5 px-4 py-3.5 sm:px-5">
            <Bone className="mt-px size-6 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <div className="flex h-[1.45rem] items-center">
                <Bone className={`h-4 ${widths[i % widths.length]}`} />
              </div>
              <div className="mt-1 flex h-5 items-center gap-3">
                <Bone className="h-3 w-16" />
                <Bone className="h-3 w-20" />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-center">
              <Bone className="size-8 rounded-full" />
              <Bone className="size-8 rounded-full" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The dashboard: progress card and week chart, four stat cards, priority panel and focus list. */
function DashboardSkeleton() {
  const card = 'card-gradient rounded-card border border-line shadow-card'
  return (
    <>
      <HeaderSkeleton />
      <QuickAddSkeleton />
      <div className="grid gap-4 lg:gap-5 xl:grid-cols-12">
        <div className={`${card} h-72 p-6 sm:p-8 xl:col-span-5`}>
          <Bone className="h-5 w-36" />
          <div className="mt-5 flex items-center gap-6">
            <Bone className="size-[168px] shrink-0 rounded-full" />
            <div className="hidden min-w-0 flex-1 gap-3 min-[420px]:grid">
              <Bone className="h-8 w-3/4" />
              <Bone className="h-4 w-1/2" />
            </div>
          </div>
        </div>
        <div className={`${card} h-72 p-5 sm:p-7 xl:col-span-7`}>
          <Bone className="h-5 w-28" />
          <div className="mt-5 flex h-52 items-end gap-2 sm:gap-4">
            {[40, 70, 30, 90, 55, 20, 65].map((height, i) => (
              <div
                key={i}
                className="max-w-12 flex-1 animate-pulse rounded-t-md bg-sunken"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:mt-5 lg:grid-cols-4 lg:gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${card} p-5 sm:p-6`}>
            <Bone className="h-10 w-14 sm:h-12" />
            <Bone className="mt-2 h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:mt-5 lg:gap-5 xl:grid-cols-12">
        <div className={`${card} h-80 p-5 sm:p-7 xl:col-span-5`}>
          <Bone className="h-5 w-32" />
          <div className="mt-6 grid gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Bone className="h-4 w-24 shrink-0" />
                <Bone className="h-3 flex-1 rounded-full" />
                <Bone className="h-4 w-6" />
              </div>
            ))}
          </div>
        </div>
        <div className={`${card} p-5 sm:p-7 xl:col-span-7`}>
          <Bone className="h-5 w-28" />
          <div className="mt-5">
            <TaskListSkeleton rows={3} />
          </div>
        </div>
      </div>
    </>
  )
}

/** The calendar: header with arrows, weekday row, five weeks of day cells, then the selected day. */
function CalendarSkeleton() {
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <>
      <HeaderSkeleton actions />
      <div className="card-gradient overflow-hidden rounded-card border border-line shadow-card">
        <div className="grid grid-cols-7 border-b border-line text-center text-sm font-medium text-ink-faint">
          {weekdays.map((name) => (
            <div key={name} className="py-3">
              {name}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: 35 }, (_, i) => (
            <div key={i} className="h-20 border-b border-r border-line p-1.5 sm:h-28 sm:p-2 lg:h-32 [&:nth-child(7n)]:border-r-0">
              <Bone className="size-8 rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <section className="mt-10">
        <div className="mb-4 px-1">
          <Bone className="h-7 w-56" />
        </div>
        <QuickAddSkeleton />
      </section>
    </>
  )
}

/** The Plan page: the day's half-hour timeline next to the "To schedule" panel. */
function PlanSkeleton() {
  return (
    <>
      <HeaderSkeleton actions />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="card-gradient rounded-card border border-line p-4 shadow-card lg:col-start-2 lg:row-start-1">
          <Bone className="h-6 w-32" />
          <Bone className="mt-2 h-4 w-3/4" />
          <div className="mt-3 grid gap-1.5">
            {[0, 1, 2].map((i) => (
              <Bone key={i} className="h-11 w-full rounded-control" />
            ))}
          </div>
        </div>
        <div className="card-gradient overflow-hidden rounded-card border border-line shadow-card lg:col-start-1 lg:row-start-1">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className={`flex h-[2.9rem] border-t ${i % 2 === 0 ? 'border-line' : 'border-dashed border-line/60'}`}>
              <div className="w-14 shrink-0 pr-3 pt-2.5 sm:w-16">{i % 2 === 0 && <Bone className="ml-auto h-3 w-8" />}</div>
              <div className="flex-1 border-l border-line" />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** The right skeleton for the page you are heading to. */
export function PageSkeleton() {
  const { pathname } = useLocation()
  let body
  if (pathname === '/' || pathname.startsWith('/dashboard')) body = <DashboardSkeleton />
  else if (pathname.startsWith('/calendar')) body = <CalendarSkeleton />
  else if (pathname.startsWith('/plan')) body = <PlanSkeleton />
  else {
    // Inbox, Today, Upcoming, Completed, Search, Tags and projects: header, add bar, list.
    const hasAdd = /^\/(inbox|today|project)/.test(pathname)
    body = (
      <>
        <HeaderSkeleton />
        {hasAdd && <QuickAddSkeleton />}
        <TaskListSkeleton />
      </>
    )
  }
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      {body}
    </div>
  )
}

/** Sidebar column, same widths and row heights as the real one. */
function SidebarSkeleton() {
  return (
    <aside className="vibrancy hidden rounded-3xl border border-line px-3 py-5 md:sticky md:top-3 md:my-3 md:ml-3 md:flex md:h-[calc(100dvh-1.5rem)] md:flex-col md:overflow-hidden">
      <div className="flex items-center gap-2.5 px-2">
        <BrandMark />
        <span className="font-display text-2xl">Planora</span>
      </div>
      <Bone className="mt-6 h-11 w-full rounded-control" />
      <Bone className="mt-3 h-10 w-full rounded-control" />
      <div className="mt-6 flex flex-col gap-0.5">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex h-10 items-center gap-3 px-3">
            <Bone className="size-5 shrink-0" />
            <Bone className="h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="mt-6">
        <h2 className="mb-1 pl-3 text-xs font-medium uppercase tracking-wider text-ink-faint">Projects</h2>
        <div className="flex h-10 items-center gap-3 px-3">
          <Bone className="size-5 shrink-0 rounded-full" />
          <Bone className="h-4 w-20" />
        </div>
      </div>
      <div className="mt-auto flex flex-col gap-3 pt-6">
        <Bone className="h-9 w-full rounded-control" />
        <Bone className="h-9 w-full rounded-control" />
        <Bone className="h-10 w-full rounded-control" />
      </div>
    </aside>
  )
}

/** Whole-screen version for the first load: the same frame as the signed-in app. */
export function AppSkeleton() {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[18rem_minmax(0,1fr)]">
      <SidebarSkeleton />
      <div className="vibrancy sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line px-4 md:hidden">
        <Bone className="-ml-2 size-9" />
        <BrandMark className="size-7" />
        <span className="font-display text-xl">Planora</span>
      </div>
      <main className="min-w-0">
        <div className="mx-auto w-full max-w-6xl px-5 pb-32 pt-8 sm:px-8 md:px-10 md:pb-20 md:pt-12">
          <PageSkeleton />
        </div>
      </main>
    </div>
  )
}
