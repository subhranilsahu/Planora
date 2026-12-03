import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui'
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation'
import { relativeDay } from '@/lib/dates'
import { queryKeys } from '@/lib/query-keys'
import { nextOccurrence } from '@/lib/recurrence'
import { supabase } from '@/lib/supabase'
import type { Task, TaskPriority } from '@/types/database'
import { importLocalTasks } from './localImport'

/**
 * Task data for the signed-in user, stored in Supabase.
 *
 * Reads go through TanStack Query (cached, re-fetched when stale). Writes are
 * "optimistic": the screen updates instantly and the save happens in the
 * background, rolling back with a message if it fails. Row Level Security in
 * the database guarantees each user only ever sees their own rows.
 */

export type NewTaskInput = {
  title: string
  description?: string
  priority?: TaskPriority
  due_at?: string | null
  due_has_time?: boolean
  project_id?: string | null
  recurrence_rule?: string | null
  remind_minutes?: number | null
}

export type TaskPatch = Partial<
  Pick<
    Task,
    | 'title'
    | 'description'
    | 'priority'
    | 'due_at'
    | 'due_has_time'
    | 'project_id'
    | 'recurrence_rule'
    | 'remind_minutes'
  >
>

type TasksContextValue = {
  tasks: Task[]
  /** True only while the very first load is running. */
  isLoading: boolean
  /** A readable error if the tasks could not be loaded, otherwise null. */
  loadError: string | null
  reload: () => void
  /**
   * Adds a task. Returns its id straight away, and a promise that resolves to true once the
   * server has saved it (false if saving failed), so related data like tags can wait for it.
   */
  addTask: (input: NewTaskInput) => { id: string; saved: Promise<boolean> }
  updateTask: (id: string, patch: TaskPatch) => void
  setCompleted: (id: string, completed: boolean) => void
  removeTask: (id: string) => void
  clearCompleted: () => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

const NO_TASKS: Task[] = []

// Note: the API returns at most 1,000 rows per request. Paging is added if lists ever get that long.
async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

/** Mount with `key={userId}` so a different account always starts clean. */
export function TasksProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const queryClient = useQueryClient()
  const { show } = useToast()
  const queryKey = queryKeys.tasks(userId)

  const query = useQuery({ queryKey, queryFn: fetchTasks })

  // Move tasks saved by earlier versions of the app (in this browser) into the account, once.
  const importStarted = useRef(false)
  useEffect(() => {
    if (importStarted.current) return
    importStarted.current = true
    importLocalTasks(userId)
      .then((count) => {
        if (count === 0) return
        void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) })
        show(`Moved ${count} ${count === 1 ? 'task' : 'tasks'} from this browser into your account.`)
      })
      .catch(() => {
        show("Couldn't move your older tasks yet. They're still saved in this browser.", 'error')
      })
  }, [userId, queryClient, show])

  const add = useOptimisticMutation<Task, Task>({
    queryKey,
    failureMessage: "Couldn't add that task. Please try again.",
    run: (task) =>
      supabase.from('tasks').insert({
        id: task.id,
        title: task.title,
        description: task.description,
        priority: task.priority,
        due_at: task.due_at,
        due_has_time: task.due_has_time,
        project_id: task.project_id,
        position: task.position,
        recurrence_rule: task.recurrence_rule,
        remind_minutes: task.remind_minutes,
      }),
    apply: (tasks, task) => [task, ...tasks],
  })

  const update = useOptimisticMutation<Task, { id: string; patch: TaskPatch }>({
    queryKey,
    failureMessage: "Couldn't save your changes. Please try again.",
    run: ({ id, patch }) => supabase.from('tasks').update(patch).eq('id', id),
    apply: (tasks, { id, patch }) =>
      tasks.map((task) => (task.id === id ? { ...task, ...patch, updated_at: new Date().toISOString() } : task)),
  })

  const complete = useOptimisticMutation<Task, { id: string; completedAt: string | null }>({
    queryKey,
    failureMessage: "Couldn't update that task. Please try again.",
    run: ({ id, completedAt }) => supabase.from('tasks').update({ completed_at: completedAt }).eq('id', id),
    apply: (tasks, { id, completedAt }) =>
      tasks.map((task) => (task.id === id ? { ...task, completed_at: completedAt } : task)),
  })

  const remove = useOptimisticMutation<Task, string>({
    queryKey,
    failureMessage: "Couldn't delete that task. Please try again.",
    run: (id) => supabase.from('tasks').delete().eq('id', id),
    apply: (tasks, id) => tasks.filter((task) => task.id !== id),
  })

  const clear = useOptimisticMutation<Task, void>({
    queryKey,
    failureMessage: "Couldn't clear the completed tasks. Please try again.",
    run: () => supabase.from('tasks').delete().not('completed_at', 'is', null),
    apply: (tasks) => tasks.filter((task) => task.completed_at === null),
  })

  const { mutateAsync: addMutateAsync } = add
  const { mutate: updateMutate } = update
  const { mutate: completeMutate } = complete
  const { mutate: removeMutate } = remove
  const { mutate: clearMutate } = clear

  const addTask = useCallback(
    (input: NewTaskInput) => {
      const now = new Date().toISOString()
      const id = crypto.randomUUID()
      const saved = addMutateAsync({
        id,
        user_id: userId,
        project_id: input.project_id ?? null,
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        priority: input.priority ?? 'none',
        due_at: input.due_at ?? null,
        due_has_time: input.due_has_time ?? false,
        completed_at: null,
        position: Date.now(),
        recurrence_rule: input.recurrence_rule ?? null,
        remind_minutes: input.remind_minutes ?? null,
        created_at: now,
        updated_at: now,
      }).then(
        () => true,
        () => false, // The failure is already reported and rolled back by the mutation.
      )
      return { id, saved }
    },
    [addMutateAsync, userId],
  )

  const updateTask = useCallback(
    (id: string, patch: TaskPatch) => {
      const clean: TaskPatch = { ...patch }
      if (clean.title !== undefined) clean.title = clean.title.trim()
      if (clean.description !== undefined) clean.description = clean.description.trim()
      updateMutate({ id, patch: clean })
    },
    [updateMutate],
  )

  const setCompleted = useCallback(
    (id: string, completed: boolean) => {
      completeMutate({ id, completedAt: completed ? new Date().toISOString() : null })
      if (!completed) return

      // A repeating task schedules its next occurrence when it is finished.
      const all = queryClient.getQueryData<Task[]>(queryKeys.tasks(userId)) ?? []
      const task = all.find((item) => item.id === id)
      if (!task || task.completed_at) return
      const next = nextOccurrence(task)
      if (!next) return

      // Ticking, unticking and ticking again must not create the same next task twice.
      const nextTime = new Date(next.due_at).getTime()
      const alreadyThere = all.some(
        (item) =>
          item.completed_at === null &&
          item.id !== id &&
          item.title === task.title &&
          item.project_id === task.project_id &&
          item.recurrence_rule === task.recurrence_rule &&
          item.due_at !== null &&
          new Date(item.due_at).getTime() === nextTime,
      )
      if (alreadyThere) return

      const created = addTask({
        title: task.title,
        description: task.description,
        priority: task.priority,
        project_id: task.project_id,
        recurrence_rule: task.recurrence_rule,
        remind_minutes: task.remind_minutes,
        ...next,
      })
      show(`Next one: ${relativeDay(new Date(next.due_at))}.`)

      // Carry the tags over to the new task, once it exists on the server.
      void created.saved.then(async (ok) => {
        if (!ok) return
        try {
          const { data } = await supabase.from('task_tags').select('tag_id').eq('task_id', id)
          if (!data || data.length === 0) return
          const { error } = await supabase
            .from('task_tags')
            .insert(data.map((row) => ({ task_id: created.id, tag_id: row.tag_id })))
          if (!error) void queryClient.invalidateQueries({ queryKey: queryKeys.taskTags(userId) })
        } catch {
          // Tags are a nicety here; the repeating task itself was saved.
        }
      })
    },
    [completeMutate, addTask, queryClient, userId, show],
  )

  const removeTask = useCallback((id: string) => removeMutate(id), [removeMutate])
  const clearCompleted = useCallback(() => clearMutate(), [clearMutate])
  const { refetch } = query
  const reload = useCallback(() => void refetch(), [refetch])

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks: query.data ?? NO_TASKS,
      isLoading: query.isLoading,
      loadError: query.isError ? ((query.error as { message?: string } | null)?.message ?? 'Unknown error') : null,
      reload,
      addTask,
      updateTask,
      setCompleted,
      removeTask,
      clearCompleted,
    }),
    [query.data, query.isLoading, query.isError, query.error, reload, addTask, updateTask, setCompleted, removeTask, clearCompleted],
  )

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks(): TasksContextValue {
  const context = useContext(TasksContext)
  if (!context) throw new Error('useTasks must be used inside <TasksProvider>')
  return context
}
