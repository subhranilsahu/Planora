import { Suspense, useEffect, useRef, useState } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { CloseIcon, MenuIcon, PlusIcon } from '@/components/icons'
import { BrandMark } from './BrandMark'
import { LampSwitch } from './LampSwitch'
import { PageSkeleton } from './PageSkeleton'
import { Button, EmptyState } from '@/components/ui'
import { useUser } from '@/features/auth/AuthProvider'
import { ProjectEditorProvider } from '@/features/projects/ProjectEditorProvider'
import { ProjectsProvider, useProjects } from '@/features/projects/ProjectsProvider'
import { useReminders } from '@/features/reminders/useReminders'
import { ShortcutsProvider } from '@/features/shortcuts/ShortcutsProvider'
import { TagsProvider } from '@/features/tags/TagsProvider'
import { TaskEditorProvider, useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { TasksProvider, useTasks } from '@/features/tasks/TasksProvider'
import { SidebarContent } from './Sidebar'

const ease = [0.22, 1, 0.36, 1] as const

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/search': 'Search',
  '/inbox': 'Inbox',
  '/today': 'Today',
  '/plan': 'Plan',
  '/upcoming': 'Upcoming',
  '/calendar': 'Calendar',
  '/completed': 'Completed',
  '/tags': 'Tags',
}

/** What the content area shows: a spinner while loading, a retry screen on failure, otherwise the page. */
function Content() {
  const tasks = useTasks()
  const projects = useProjects()

  if (tasks.isLoading || projects.isLoading) return <PageSkeleton />

  const error = tasks.loadError ?? projects.loadError
  if (error) {
    return (
      <EmptyState
        title="Couldn't load your tasks"
        description={`${error}. Check your connection and try again. If this mentions permissions, run supabase/migrations/0002_grants.sql in the Supabase SQL editor.`}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              tasks.reload()
              projects.reload()
            }}
          >
            Try again
          </Button>
        }
      />
    )
  }

  return <AnimatedOutlet />
}

/**
 * The current page. The wrapper is re-created on every navigation, which replays the
 * staggered entrance of its sections (the `.page` rules in index.css).
 */
function AnimatedOutlet() {
  const location = useLocation()
  const outlet = useOutlet()
  return (
    <div key={location.pathname} className="page">
      <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
    </div>
  )
}

function ShellLayout() {
  const { openNew } = useTaskEditor()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const drawerWasOpen = useRef(false)
  const firstPage = useRef(true)
  useReminders()

  // When the drawer closes, hand focus back to the button that opened it.
  useEffect(() => {
    if (drawerWasOpen.current && !drawerOpen) menuButtonRef.current?.focus()
    drawerWasOpen.current = drawerOpen
  }, [drawerOpen])

  // Each page gets its own tab title, and after a navigation focus moves to the page so
  // keyboard and screen-reader users start at the top of the new content.
  useEffect(() => {
    const name = PAGE_TITLES[pathname] ?? (pathname.startsWith('/project/') ? 'Project' : null)
    document.title = name ? `${name} · Planora` : 'Planora'
    if (firstPage.current) {
      firstPage.current = false
      return
    }
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  // Esc closes the mobile drawer.
  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  return (
    <div className="min-h-svh md:grid md:grid-cols-[18rem_minmax(0,1fr)]">
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-control focus:bg-accent-fill focus:px-4 focus:py-2 focus:text-accent-ink"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        inert={drawerOpen}
        className="vibrancy hidden rounded-3xl border border-line px-3 py-5 md:sticky md:top-3 md:my-3 md:ml-3 md:flex md:h-[calc(100dvh-1.5rem)] md:flex-col md:overflow-y-auto [&>*]:shrink-0"
      >
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div
        inert={drawerOpen}
        className="vibrancy sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line px-4 md:hidden"
      >
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="-ml-2 grid size-9 place-items-center rounded-control text-ink-muted hover:bg-sunken hover:text-ink"
        >
          <MenuIcon />
        </button>
        <BrandMark className="size-7" />
        <span className="font-display text-xl">Planora</span>
      </div>

      {/* Pull-cord for light and dark mode, hanging from the top-right corner */}
      <LampSwitch />

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDrawerOpen(false)}
          />
        )}
        {drawerOpen && (
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[88vw] flex-col overflow-y-auto vibrancy border-r border-line px-3 py-5 md:hidden [&>*]:shrink-0"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.25, ease }}
          >
            <button
              type="button"
              autoFocus
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-5 grid size-8 place-items-center rounded-control text-ink-muted hover:bg-sunken hover:text-ink"
            >
              <CloseIcon className="size-4" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </motion.aside>
        )}
      </AnimatePresence>

      <main id="main" ref={mainRef} tabIndex={-1} inert={drawerOpen} className="min-w-0 outline-none">
        <div className="mx-auto w-full max-w-6xl px-5 pb-32 pt-8 sm:px-8 md:px-10 md:pb-20 md:pt-12">
          <Content />
        </div>
      </main>

      {/* Mobile: quick access to a new task */}
      <button
        type="button"
        onClick={() => openNew()}
        inert={drawerOpen}
        aria-label="New task"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-30 grid size-14 place-items-center rounded-full bg-accent-fill text-accent-ink shadow-float transition active:scale-90 md:hidden"
      >
        <PlusIcon className="size-6" />
      </button>
    </div>
  )
}

/** The signed-in app frame: sidebar, content area and the editors. */
export function AppShell() {
  const user = useUser()
  return (
    <TasksProvider key={user.id} userId={user.id}>
      <ProjectsProvider key={user.id} userId={user.id}>
        <TagsProvider key={user.id} userId={user.id}>
          <TaskEditorProvider>
            <ProjectEditorProvider>
              <ShortcutsProvider>
                <ShellLayout />
              </ShortcutsProvider>
            </ProjectEditorProvider>
          </TaskEditorProvider>
        </TagsProvider>
      </ProjectsProvider>
    </TasksProvider>
  )
}
