import { useEffect, useState } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { CloseIcon, MenuIcon, PlusIcon } from '@/components/icons'
import { BrandMark } from './BrandMark'
import { Button, EmptyState, Spinner } from '@/components/ui'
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

/** What the content area shows: a spinner while loading, a retry screen on failure, otherwise the page. */
function Content() {
  const tasks = useTasks()
  const projects = useProjects()

  if (tasks.isLoading || projects.isLoading) {
    return (
      <div role="status" className="grid place-items-center py-24">
        <Spinner className="size-6 text-ink-faint" />
        <span className="sr-only">Loading your tasks</span>
      </div>
    )
  }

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
      {outlet}
    </div>
  )
}

function ShellLayout() {
  const { openNew } = useTaskEditor()
  const [drawerOpen, setDrawerOpen] = useState(false)
  useReminders()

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
    <div className="min-h-dvh md:grid md:grid-cols-[18rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="vibrancy hidden border-r border-line px-3 py-5 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:overflow-y-auto">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="vibrancy sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line px-4 md:hidden">
        <button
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
            className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[88vw] flex-col overflow-y-auto border-r border-line bg-canvas px-3 py-5 md:hidden"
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

      <main className="min-w-0">
        <div className="mx-auto w-full max-w-6xl px-5 pb-32 pt-8 sm:px-8 md:px-10 md:pb-20 md:pt-12">
          <Content />
        </div>
      </main>

      {/* Mobile: quick access to a new task */}
      <button
        type="button"
        onClick={() => openNew()}
        aria-label="New task"
        className="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-accent text-white shadow-float transition active:scale-90 md:hidden"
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
