import { useEffect, useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Button, Dialog, Input } from '@/components/ui'
import { useTasks } from '@/features/tasks/TasksProvider'
import type { Project } from '@/types/database'
import { useProjects } from './ProjectsProvider'

/** Choices for a project's colour. Mid-tones, so they read well in light and dark themes. */
const COLORS = [
  { value: '#6B665E', label: 'Stone' },
  { value: '#2F6B55', label: 'Green' },
  { value: '#3B6FB6', label: 'Blue' },
  { value: '#7A5AC8', label: 'Purple' },
  { value: '#C25B8A', label: 'Pink' },
  { value: '#C2492F', label: 'Red' },
  { value: '#C48A1A', label: 'Amber' },
  { value: '#2A9D9D', label: 'Teal' },
] as const

type ProjectFormProps = { formId: string; project: Project | null; onDone: () => void }

/** The form fields. Mounted only while the dialog is open, so it always starts fresh. */
function ProjectForm({ formId, project, onDone }: ProjectFormProps) {
  const { addProject, updateProject } = useProjects()
  const navigate = useNavigate()
  const [name, setName] = useState(project?.name ?? '')
  const [color, setColor] = useState<string>(project?.color ?? COLORS[1].value)
  const [nameError, setNameError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Give your project a name.')
      return
    }

    if (project) {
      updateProject(project.id, { name: trimmed, color })
    } else {
      const id = addProject({ name: trimmed, color })
      navigate(`/project/${id}`)
    }
    onDone()
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="grid gap-5" noValidate>
      <Input
        label="Name"
        value={name}
        maxLength={80}
        placeholder="e.g. Website redesign"
        error={nameError}
        onChange={(event) => {
          setName(event.target.value)
          if (nameError) setNameError(undefined)
        }}
      />

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">Colour</legend>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="color"
                value={option.value}
                aria-label={option.label}
                checked={color === option.value}
                onChange={() => setColor(option.value)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                style={{ backgroundColor: option.value }}
                className="block size-7 rounded-full ring-offset-2 ring-offset-surface transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
              />
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  )
}

type ProjectEditorProps = { open: boolean; onClose: () => void; project: Project | null }

/** Dialog for creating, renaming, recolouring and deleting a project. */
export function ProjectEditor({ open, onClose, project }: ProjectEditorProps) {
  const formId = useId()
  const { removeProject } = useProjects()
  const { tasks } = useTasks()
  const navigate = useNavigate()
  const location = useLocation()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    if (!open) setConfirmingDelete(false)
  }, [open])

  const taskCount = project ? tasks.filter((task) => task.project_id === project.id).length : 0

  function handleDelete() {
    if (!project) return
    const wasViewing = location.pathname === `/project/${project.id}`
    removeProject(project.id)
    onClose()
    if (wasViewing) navigate('/inbox', { replace: true })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={project ? 'Edit project' : 'New project'}
      description={
        confirmingDelete
          ? taskCount > 0
            ? `Its ${taskCount} ${taskCount === 1 ? 'task moves' : 'tasks move'} to your Inbox. Nothing else is deleted.`
            : 'This project is empty.'
          : undefined
      }
      footer={
        <>
          {project &&
            (confirmingDelete ? (
              <Button variant="danger" className="mr-auto" onClick={handleDelete}>
                Yes, delete project
              </Button>
            ) : (
              <Button variant="ghost" className="mr-auto text-danger" onClick={() => setConfirmingDelete(true)}>
                Delete
              </Button>
            ))}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {project ? 'Save' : 'Create project'}
          </Button>
        </>
      }
    >
      <ProjectForm formId={formId} project={project} onDone={onClose} />
    </Dialog>
  )
}
