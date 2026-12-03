import { format } from 'date-fns'
import { SunIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui'
import { startOfToday } from '@/lib/dates'
import { todayTasks } from '@/features/tasks/selectors'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskGroup } from '@/features/tasks/TaskList'
import { useTasks } from '@/features/tasks/TasksProvider'

export function TodayView() {
  const { tasks } = useTasks()
  const today = startOfToday()
  const { overdue, dueToday } = todayTasks(tasks, today)
  const total = overdue.length + dueToday.length

  return (
    <>
      <PageHeader
        title="Today"
        subtitle={`${format(today, 'EEEE, d MMMM')}${total > 0 ? ` · ${total} to do` : ''}`}
      />
      <QuickAdd defaultDue={today} placeholder="Add a task for today…" />
      {total === 0 ? (
        <EmptyState
          icon={<SunIcon className="size-6" />}
          title="All clear for today"
          description="Nothing due. Enjoy the quiet, or add something above."
        />
      ) : (
        <>
          <TaskGroup title="Overdue" tasks={overdue} tone="danger" />
          <TaskGroup title={overdue.length > 0 ? 'Today' : 'Due today'} tasks={dueToday} meta="time" />
        </>
      )}
    </>
  )
}
