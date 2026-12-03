import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Task } from '@/types/database'
import { TaskEditor } from './TaskEditor'
import { useTasks } from './TasksProvider'

type EditorState =
  | { kind: 'closed' }
  | { kind: 'new'; defaultDue: Date | null; defaultProjectId: string | null }
  | { kind: 'edit'; taskId: string }

type TaskEditorApi = {
  /** Open the editor for a new task, optionally pre-filled with a due day or project. */
  openNew: (options?: { defaultDue?: Date | null; projectId?: string | null }) => void
  openEdit: (task: Task) => void
}

const TaskEditorContext = createContext<TaskEditorApi | null>(null)

/** Owns the single task editor dialog so any screen can open it. */
export function TaskEditorProvider({ children }: { children: ReactNode }) {
  const { tasks } = useTasks()
  const [state, setState] = useState<EditorState>({ kind: 'closed' })

  const close = useCallback(() => setState({ kind: 'closed' }), [])

  const api = useMemo<TaskEditorApi>(
    () => ({
      openNew: (options) =>
        setState({
          kind: 'new',
          defaultDue: options?.defaultDue ?? null,
          defaultProjectId: options?.projectId ?? null,
        }),
      openEdit: (task) => setState({ kind: 'edit', taskId: task.id }),
    }),
    [],
  )

  const editing = state.kind === 'edit' ? (tasks.find((task) => task.id === state.taskId) ?? null) : null
  const open = state.kind === 'new' || (state.kind === 'edit' && editing !== null)

  return (
    <TaskEditorContext.Provider value={api}>
      {children}
      <TaskEditor
        open={open}
        onClose={close}
        task={editing}
        defaultDue={state.kind === 'new' ? state.defaultDue : null}
        defaultProjectId={state.kind === 'new' ? state.defaultProjectId : null}
      />
    </TaskEditorContext.Provider>
  )
}

export function useTaskEditor(): TaskEditorApi {
  const context = useContext(TaskEditorContext)
  if (!context) throw new Error('useTaskEditor must be used inside <TaskEditorProvider>')
  return context
}
