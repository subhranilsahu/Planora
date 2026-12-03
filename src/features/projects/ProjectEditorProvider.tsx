import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Project } from '@/types/database'
import { ProjectEditor } from './ProjectEditor'
import { useProjects } from './ProjectsProvider'

type EditorState = { kind: 'closed' } | { kind: 'new' } | { kind: 'edit'; projectId: string }

type ProjectEditorApi = {
  openNew: () => void
  openEdit: (project: Project) => void
}

const ProjectEditorContext = createContext<ProjectEditorApi | null>(null)

/** Owns the single project editor dialog so the sidebar and project pages can both open it. */
export function ProjectEditorProvider({ children }: { children: ReactNode }) {
  const { projects } = useProjects()
  const [state, setState] = useState<EditorState>({ kind: 'closed' })

  const close = useCallback(() => setState({ kind: 'closed' }), [])

  const api = useMemo<ProjectEditorApi>(
    () => ({
      openNew: () => setState({ kind: 'new' }),
      openEdit: (project) => setState({ kind: 'edit', projectId: project.id }),
    }),
    [],
  )

  const editing = state.kind === 'edit' ? (projects.find((project) => project.id === state.projectId) ?? null) : null
  const open = state.kind === 'new' || (state.kind === 'edit' && editing !== null)

  return (
    <ProjectEditorContext.Provider value={api}>
      {children}
      <ProjectEditor open={open} onClose={close} project={editing} />
    </ProjectEditorContext.Provider>
  )
}

export function useProjectEditor(): ProjectEditorApi {
  const context = useContext(ProjectEditorContext)
  if (!context) throw new Error('useProjectEditor must be used inside <ProjectEditorProvider>')
  return context
}
