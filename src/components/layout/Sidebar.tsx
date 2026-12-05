import { useId, type ReactNode } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { Link, NavLink } from 'react-router'
import {
  CalendarIcon,
  ChartIcon,
  CheckCircleIcon,
  ClockIcon,
  InboxIcon,
  PlanIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  TagIcon,
} from '@/components/icons'
import { Button, useToast } from '@/components/ui'
import { useAuth, useUser } from '@/features/auth/AuthProvider'
import { DeleteAccount } from '@/features/auth/DeleteAccount'
import { EditName } from '@/features/auth/EditName'
import { useProjectEditor } from '@/features/projects/ProjectEditorProvider'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { PushToggle } from '@/features/push/PushToggle'
import { InstallButton } from '@/features/pwa/InstallButton'
import { AccentPicker } from './AccentPicker'
import { BrandMark } from './BrandMark'
import { useTheme, type Theme } from '@/hooks/useTheme'
import { cn } from '@/lib/cn'
import { rescheduleTo, startOfToday } from '@/lib/dates'
import { modKey } from '@/features/shortcuts/ShortcutsHelp'
import { useShortcuts } from '@/features/shortcuts/ShortcutsProvider'
import { useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { openCountsByProject, taskCounts } from '@/features/tasks/selectors'
import { useTasks, type TaskPatch } from '@/features/tasks/TasksProvider'
import { useTaskDrop } from '@/features/tasks/useTaskDrop'
import type { Task } from '@/types/database'

function Logo() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5 rounded-control">
      <BrandMark />
      <span className="font-display text-2xl">Planora</span>
    </Link>
  )
}

const themeOptions: Array<{ value: Theme; label: string }> = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return (
    <div role="group" aria-label="Theme" className="flex gap-1 rounded-control border border-line bg-surface p-1">
      {themeOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={theme === option.value}
          onClick={() => setTheme(option.value)}
          className={cn(
            'flex-1 rounded-[8px] py-1.5 text-sm font-medium transition-colors duration-150',
            theme === option.value ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function NavItem({
  to,
  icon,
  label,
  count,
  onNavigate,
  onDropTask,
}: {
  to: string
  icon: ReactNode
  label: string
  count?: number
  onNavigate?: () => void
  /** When given, a task can be dragged onto this link. */
  onDropTask?: (taskId: string) => void
}) {
  const { over, props } = useTaskDrop(onDropTask)
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      {...props}
      className={({ isActive }) =>
        cn(
          'relative flex h-10 items-center rounded-control px-3 text-[0.95rem] font-medium transition-colors duration-150',
          isActive ? 'text-ink' : 'text-ink-muted hover:bg-ink/5 hover:text-ink',
          over && 'bg-accent-soft text-ink ring-2 ring-accent/60',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="nav-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-control bg-ink/[0.08]"
            />
          )}
          <span className="relative flex flex-1 items-center gap-3">
            <span className={cn('transition-colors duration-150', isActive && 'text-accent')}>{icon}</span>
            <span className="flex-1 truncate">{label}</span>
            {count !== undefined && count > 0 && (
              <span className="text-sm tabular-nums text-ink-faint">{count}</span>
            )}
          </span>
        </>
      )}
    </NavLink>
  )
}

/** Everything inside the sidebar. Used by the desktop sidebar and the mobile drawer. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const groupId = useId()
  const { tasks, updateTask } = useTasks()
  const { openNew } = useTaskEditor()
  const { openPalette, openHelp } = useShortcuts()
  const { show } = useToast()
  const counts = taskCounts(tasks)

  /** Build a drop handler that changes a task and tells the person what happened. */
  function dropOn(patchFor: (task: Task) => TaskPatch, message: string) {
    return (taskId: string) => {
      const task = tasks.find((item) => item.id === taskId)
      if (!task) return
      updateTask(taskId, patchFor(task))
      show(message)
    }
  }
  const { projects } = useProjects()
  const { openNew: openNewProject } = useProjectEditor()
  const projectCounts = openCountsByProject(tasks)
  const user = useUser()
  const { signOut } = useAuth()
  const displayName =
    typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name.trim()
      ? user.user_metadata.display_name
      : null

  return (
    <LayoutGroup id={groupId}>
      <div className="px-2">
        <Logo />
      </div>

      <Button
        className="mt-6 w-full"
        onClick={() => {
          onNavigate?.()
          openNew()
        }}
      >
        <PlusIcon className="size-4" />
        New task
      </Button>
      <button
        type="button"
        onClick={() => {
          onNavigate?.()
          openPalette()
        }}
        className="mt-3 flex h-10 w-full items-center gap-3 rounded-control bg-ink/5 px-3 text-[0.95rem] text-ink-muted transition duration-150 hover:bg-ink/10 hover:text-ink"
      >
        <SearchIcon />
        <span className="flex-1 text-left">Quick find</span>
        <kbd className="font-sans text-[12px] text-ink-faint">{modKey} K</kbd>
      </button>

      <nav aria-label="Main" className="stagger-in mt-6 flex flex-col gap-0.5">
        <NavItem to="/dashboard" icon={<ChartIcon />} label="Dashboard" onNavigate={onNavigate} />
        <NavItem to="/search" icon={<SearchIcon />} label="Search" onNavigate={onNavigate} />
        <NavItem
          to="/inbox"
          icon={<InboxIcon />}
          label="Inbox"
          count={counts.inbox}
          onNavigate={onNavigate}
          onDropTask={dropOn(() => ({ project_id: null }), 'Moved to Inbox.')}
        />
        <NavItem
          to="/today"
          icon={<SunIcon />}
          label="Today"
          count={counts.today}
          onNavigate={onNavigate}
          onDropTask={dropOn((task) => rescheduleTo(task, startOfToday()), 'Moved to Today.')}
        />
        <NavItem to="/plan" icon={<PlanIcon />} label="Plan" onNavigate={onNavigate} />
        <NavItem to="/upcoming" icon={<ClockIcon />} label="Upcoming" onNavigate={onNavigate} />
        <NavItem to="/calendar" icon={<CalendarIcon />} label="Calendar" onNavigate={onNavigate} />
        <NavItem to="/completed" icon={<CheckCircleIcon />} label="Completed" onNavigate={onNavigate} />
        <NavItem to="/tags" icon={<TagIcon />} label="Tags" onNavigate={onNavigate} />
      </nav>

      <div className="mt-6 shrink-0">
        <div className="mb-1 flex items-center justify-between pl-3 pr-1">
          <h2 className="text-xs font-medium uppercase tracking-wider text-ink-faint">Projects</h2>
          <button
            type="button"
            aria-label="New project"
            onClick={() => {
              onNavigate?.()
              openNewProject()
            }}
            className="grid size-7 place-items-center rounded-control text-ink-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <PlusIcon className="size-4" />
          </button>
        </div>
        {projects.length === 0 ? (
          <p className="px-3 text-[13px] text-ink-faint">Group related tasks into projects.</p>
        ) : (
          <nav aria-label="Projects" className="flex flex-col gap-0.5">
            {projects.map((project) => (
              <NavItem
                key={project.id}
                to={`/project/${project.id}`}
                label={project.name}
                count={projectCounts.get(project.id)}
                onNavigate={onNavigate}
                onDropTask={dropOn(() => ({ project_id: project.id }), `Moved to ${project.name}.`)}
                icon={
                  <span aria-hidden className="grid size-5 shrink-0 place-items-center">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: project.color }} />
                  </span>
                }
              />
            ))}
          </nav>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-6">
        <InstallButton />
        <PushToggle />
        <AccentPicker />
        <button
          type="button"
          onClick={() => {
            onNavigate?.()
            openHelp()
          }}
          className="px-2 text-left text-[12px] text-ink-faint transition-colors hover:text-ink"
        >
          Keyboard shortcuts <kbd className="font-sans">?</kbd>
        </button>
        <div className="flex items-center gap-2 px-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <p className="truncate text-[13px] font-medium">
                {displayName ?? (user.is_anonymous ? 'Guest' : 'Add your name')}
              </p>
              <EditName current={displayName ?? ''} />
            </div>
            <p className="truncate text-[12px] text-ink-faint">{user.email ?? 'Guest account, this device only'}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void signOut()}>
            Log out
          </Button>
        </div>
        <DeleteAccount />
        <ThemeSwitch />
      </div>
    </LayoutGroup>
  )
}
