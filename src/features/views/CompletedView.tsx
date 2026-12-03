import { useState } from 'react'
import { CheckCircleIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, EmptyState } from '@/components/ui'
import { completedTasks } from '@/features/tasks/selectors'
import { TaskList } from '@/features/tasks/TaskList'
import { useTasks } from '@/features/tasks/TasksProvider'

export function CompletedView() {
  const { tasks, clearCompleted } = useTasks()
  const [confirming, setConfirming] = useState(false)
  const done = completedTasks(tasks)
  const count = done.length

  const actions =
    count === 0 ? undefined : confirming ? (
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            clearCompleted()
            setConfirming(false)
          }}
        >
          Delete {count} {count === 1 ? 'task' : 'tasks'}
        </Button>
      </div>
    ) : (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        Clear all
      </Button>
    )

  return (
    <>
      <PageHeader
        title="Completed"
        subtitle={count === 0 ? 'Nothing finished yet' : `${count} ${count === 1 ? 'task' : 'tasks'} done`}
        actions={actions}
      />
      {count === 0 ? (
        <EmptyState
          icon={<CheckCircleIcon className="size-6" />}
          title="Nothing completed yet"
          description="Tick a task off and it will wait here. Untick it to bring it back."
        />
      ) : (
        <TaskList tasks={done} meta="completed" />
      )}
    </>
  )
}
