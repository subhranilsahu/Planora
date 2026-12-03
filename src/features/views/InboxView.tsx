import { InboxIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui'
import { inboxTasks } from '@/features/tasks/selectors'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskList } from '@/features/tasks/TaskList'
import { useTasks } from '@/features/tasks/TasksProvider'

export function InboxView() {
  const { tasks } = useTasks()
  const inbox = inboxTasks(tasks)

  return (
    <>
      <PageHeader
        title="Inbox"
        subtitle={inbox.length === 0 ? 'Nothing waiting' : `${inbox.length} ${inbox.length === 1 ? 'task' : 'tasks'} to sort out`}
      />
      <QuickAdd placeholder="Capture a task…" />
      {inbox.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="size-6" />}
          title="Your inbox is empty"
          description="Capture anything on your mind above. You can sort it out later."
        />
      ) : (
        <TaskList tasks={inbox} />
      )}
    </>
  )
}
