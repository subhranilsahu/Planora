import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation'
import { queryKeys } from '@/lib/query-keys'
import { supabase } from '@/lib/supabase'
import type { Project, Task } from '@/types/database'

/** Project data for the signed-in user, stored in Supabase (same approach as tasks). */

export type ProjectInput = { name: string; color: string }

type ProjectsContextValue = {
  projects: Project[]
  isLoading: boolean
  loadError: string | null
  reload: () => void
  /** Creates a project and returns its id straight away, so the app can open it immediately. */
  addProject: (input: ProjectInput) => string
  updateProject: (id: string, patch: Partial<ProjectInput>) => void
  /** Deletes a project. Its tasks are not deleted: they move back to the Inbox. */
  removeProject: (id: string) => void
}

const ProjectsContext = createContext<ProjectsContextValue | null>(null)

const NO_PROJECTS: Project[] = []

async function fetchProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .is('archived_at', null)
    .order('position', { ascending: true })
  if (error) throw error
  return data
}

/** Mount with `key={userId}` so a different account always starts clean. */
export function ProjectsProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const queryClient = useQueryClient()
  const queryKey = queryKeys.projects(userId)
  const tasksKey = queryKeys.tasks(userId)

  const query = useQuery({ queryKey, queryFn: fetchProjects })

  const add = useOptimisticMutation<Project, Project>({
    queryKey,
    failureMessage: "Couldn't create that project. Please try again.",
    run: (project) =>
      supabase
        .from('projects')
        .insert({ id: project.id, name: project.name, color: project.color, position: project.position }),
    apply: (projects, project) => [...projects, project],
  })

  const update = useOptimisticMutation<Project, { id: string; patch: Partial<ProjectInput> }>({
    queryKey,
    failureMessage: "Couldn't save your changes. Please try again.",
    run: ({ id, patch }) => supabase.from('projects').update(patch).eq('id', id),
    apply: (projects, { id, patch }) =>
      projects.map((project) => (project.id === id ? { ...project, ...patch } : project)),
  })

  const remove = useOptimisticMutation<Project, string>({
    queryKey,
    failureMessage: "Couldn't delete that project. Please try again.",
    run: (id) => supabase.from('projects').delete().eq('id', id),
    apply: (projects, id) => projects.filter((project) => project.id !== id),
  })

  const { mutate: addMutate } = add
  const { mutate: updateMutate } = update
  const { mutate: removeMutate } = remove

  const addProject = useCallback(
    (input: ProjectInput) => {
      const id = crypto.randomUUID()
      const now = new Date().toISOString()
      addMutate({
        id,
        user_id: userId,
        name: input.name.trim(),
        color: input.color,
        position: Date.now(),
        archived_at: null,
        created_at: now,
        updated_at: now,
      })
      return id
    },
    [addMutate, userId],
  )

  const updateProject = useCallback(
    (id: string, patch: Partial<ProjectInput>) => {
      const clean = { ...patch }
      if (clean.name !== undefined) clean.name = clean.name.trim()
      updateMutate({ id, patch: clean })
    },
    [updateMutate],
  )

  const removeProject = useCallback(
    (id: string) => {
      // The database moves the project's tasks to the Inbox; mirror that on screen right away.
      queryClient.setQueryData<Task[]>(tasksKey, (tasks) =>
        tasks?.map((task) => (task.project_id === id ? { ...task, project_id: null } : task)),
      )
      removeMutate(id, {
        // Re-fetch tasks either way so the screen matches the database, even if the delete failed.
        onSettled: () => void queryClient.invalidateQueries({ queryKey: tasksKey }),
      })
    },
    [queryClient, removeMutate, tasksKey],
  )

  const { refetch } = query
  const reload = useCallback(() => void refetch(), [refetch])

  const value = useMemo<ProjectsContextValue>(
    () => ({
      projects: query.data ?? NO_PROJECTS,
      isLoading: query.isLoading,
      loadError: query.isError ? ((query.error as { message?: string } | null)?.message ?? 'Unknown error') : null,
      reload,
      addProject,
      updateProject,
      removeProject,
    }),
    [query.data, query.isLoading, query.isError, query.error, reload, addProject, updateProject, removeProject],
  )

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}

export function useProjects(): ProjectsContextValue {
  const context = useContext(ProjectsContext)
  if (!context) throw new Error('useProjects must be used inside <ProjectsProvider>')
  return context
}
