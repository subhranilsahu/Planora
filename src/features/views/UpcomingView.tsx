import { addDays } from 'date-fns'
import { CalendarIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui'
import { dayHeading, startOfToday } from '@/lib/dates'
import { upcomingGroups } from '@/features/tasks/selectors'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskGroup } from '@/features/tasks/TaskList'
import { useTasks } from '@/features/tasks/TasksProvider'

export function UpcomingView() {
  const { tasks } = useTasks()
  const today = startOfToday()
  const groups = upcomingGroups(tasks, today)
  const total = groups.reduce((sum, group) => sum + group.tasks.length, 0)

  return (
    <>
      <PageHeader
        title="Upcoming"
        subtitle={total === 0 ? 'Nothing scheduled yet' : `${total} ${total === 1 ? 'task' : 'tasks'} ahead`}
      />
      <QuickAdd defaultDue={addDays(today, 1)} placeholder="Plan something for tomorrow…" />
      {groups.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon className="size-6" />}
          title="Nothing coming up"
          description="Tasks with a future due date will appear here, grouped by day."
        />
      ) : (
        groups.map((group) => (
          <TaskGroup key={group.date.getTime()} title={dayHeading(group.date, today)} tasks={group.tasks} meta="time" />
        ))
      )}
    </>
  )
}
