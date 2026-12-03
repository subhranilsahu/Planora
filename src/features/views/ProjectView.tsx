import { Link, useParams } from 'react-router'
import { FolderIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, EmptyState } from '@/components/ui'
import { useProjectEditor } from '@/features/projects/ProjectEditorProvider'
import { useProjects } from '@/features/projects/ProjectsProvider'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskGroup, TaskList } from '@/features/tasks/TaskList'
import { projectDoneTasks, projectTasks } from '@/features/tasks/selectors'
import { useTasks } from '@/features/tasks/TasksProvider'

export function ProjectView() {
  const { projectId } = useParams()
  const { projects } = useProjects()
  const { tasks } = useTasks()
  const { openEdit } = useProjectEditor()

  const project = projects.find((candidate) => candidate.id === projectId)

  if (!project) {
    return (
      <EmptyState
        icon={<FolderIcon className="size-6" />}
        title="Project not found"
        description="It may have been deleted, or the link is old."
        action={
          <Link to="/inbox" className="text-sm font-medium text-accent hover:underline">
            Go to your inbox
          </Link>
        }
      />
    )
  }

  const open = projectTasks(tasks, project.id)
  const done = projectDoneTasks(tasks, project.id)

  return (
    <>
      <PageHeader
        title={project.name}
        subtitle={open.length === 0 ? 'Nothing open' : `${open.length} ${open.length === 1 ? 'task' : 'tasks'} to do`}
        actions={
          <Button size="sm" variant="secondary" onClick={() => openEdit(project)}>
            Edit
          </Button>
        }
      />
      <QuickAdd projectId={project.id} placeholder="Add a task to this project…" />

      {open.length === 0 && done.length === 0 ? (
        <EmptyState
          icon={<FolderIcon className="size-6" />}
          title="A fresh project"
          description="Add the first task above. Everything you add here stays grouped together."
        />
      ) : (
        <>
          <TaskList tasks={open} showProject={false} />
          <TaskGroup title="Done" tasks={done} meta="completed" showProject={false} />
        </>
      )}
    </>
  )
}
