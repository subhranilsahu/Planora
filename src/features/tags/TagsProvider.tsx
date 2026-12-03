import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui'
import { useOptimisticMutation } from '@/hooks/useOptimisticMutation'
import { queryKeys } from '@/lib/query-keys'
import { supabase } from '@/lib/supabase'
import type { Tag, TaskTag } from '@/types/database'
import { normalizeTagNames } from './tagUtils'

/**
 * Tags and which tasks carry them, stored in Supabase.
 *
 * Tags are loaded in the background and are not required for the app to work:
 * if they fail to load, tasks still show, just without tags.
 */

type TagsContextValue = {
  /** All of the user's tags, A to Z. */
  tags: Tag[]
  /** The tags on each task, keyed by task id. */
  tagsByTask: Map<string, Tag[]>
  /** How many tasks carry each tag, keyed by tag id. */
  taskCountByTag: Map<string, number>
  /**
   * Sets the exact list of tags on a task. Unknown names become new tags.
   * For a task that is still being created, pass the promise from addTask so the
   * tags are only saved after the task exists on the server.
   */
  setTaskTags: (taskId: string, names: string[], after?: Promise<boolean>) => void
  renameTag: (id: string, name: string) => void
  /** Deletes a tag. Tasks that had it are kept; they just lose the label. */
  deleteTag: (id: string) => void
}

const TagsContext = createContext<TagsContextValue | null>(null)

const NO_TAGS: Tag[] = []
const NO_LINKS: TaskTag[] = []

async function fetchTags(): Promise<Tag[]> {
  const { data, error } = await supabase.from('tags').select('*')
  if (error) throw error
  return data
}

async function fetchTaskTags(): Promise<TaskTag[]> {
  const { data, error } = await supabase.from('task_tags').select('*')
  if (error) throw error
  return data
}

/** Mount with `key={userId}` so a different account always starts clean. */
export function TagsProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const queryClient = useQueryClient()
  const { show } = useToast()
  const tagsKey = queryKeys.tags(userId)
  const taskTagsKey = queryKeys.taskTags(userId)

  const tagsQuery = useQuery({ queryKey: tagsKey, queryFn: fetchTags })
  const linksQuery = useQuery({ queryKey: taskTagsKey, queryFn: fetchTaskTags })

  const tags = useMemo(
    () => [...(tagsQuery.data ?? NO_TAGS)].sort((a, b) => a.name.localeCompare(b.name)),
    [tagsQuery.data],
  )

  const { tagsByTask, taskCountByTag } = useMemo(() => {
    const tagById = new Map(tags.map((tag) => [tag.id, tag]))
    const byTask = new Map<string, Tag[]>()
    const counts = new Map<string, number>()

    for (const link of linksQuery.data ?? NO_LINKS) {
      const tag = tagById.get(link.tag_id)
      if (!tag) continue
      let list = byTask.get(link.task_id)
      if (!list) {
        list = []
        byTask.set(link.task_id, list)
      }
      list.push(tag)
      counts.set(tag.id, (counts.get(tag.id) ?? 0) + 1)
    }
    for (const list of byTask.values()) list.sort((a, b) => a.name.localeCompare(b.name))
    return { tagsByTask: byTask, taskCountByTag: counts }
  }, [tags, linksQuery.data])

  const rename = useOptimisticMutation<Tag, { id: string; name: string }>({
    queryKey: tagsKey,
    failureMessage: "Couldn't rename that tag. The name may already be in use.",
    run: ({ id, name }) => supabase.from('tags').update({ name }).eq('id', id),
    apply: (items, { id, name }) => items.map((tag) => (tag.id === id ? { ...tag, name } : tag)),
  })

  const remove = useOptimisticMutation<Tag, string>({
    queryKey: tagsKey,
    failureMessage: "Couldn't delete that tag. Please try again.",
    run: (id) => supabase.from('tags').delete().eq('id', id),
    apply: (items, id) => items.filter((tag) => tag.id !== id),
  })

  const { mutate: renameMutate } = rename
  const { mutate: removeMutate } = remove

  const renameTag = useCallback(
    (id: string, name: string) => renameMutate({ id, name: name.trim() }),
    [renameMutate],
  )

  const deleteTag = useCallback(
    (id: string) => {
      // The database drops the links to this tag; mirror that on screen right away.
      queryClient.setQueryData<TaskTag[]>(taskTagsKey, (links) => links?.filter((link) => link.tag_id !== id))
      removeMutate(id, { onSettled: () => void queryClient.invalidateQueries({ queryKey: taskTagsKey }) })
    },
    [queryClient, removeMutate, taskTagsKey],
  )

  const setTaskTags = useCallback(
    (taskId: string, rawNames: string[], after?: Promise<boolean>) => {
      const names = normalizeTagNames(rawNames)
      const now = new Date().toISOString()

      // Work out which tags the task should end up with, creating objects for new ones.
      const known = new Map((queryClient.getQueryData<Tag[]>(tagsKey) ?? []).map((tag) => [tag.name.toLowerCase(), tag]))
      const created: Tag[] = []
      const wantedIds: string[] = []
      for (const name of names) {
        let tag = known.get(name.toLowerCase())
        if (!tag) {
          tag = { id: crypto.randomUUID(), user_id: userId, name, created_at: now, updated_at: now }
          known.set(name.toLowerCase(), tag)
          created.push(tag)
        }
        wantedIds.push(tag.id)
      }

      const before = (queryClient.getQueryData<TaskTag[]>(taskTagsKey) ?? NO_LINKS)
        .filter((link) => link.task_id === taskId)
        .map((link) => link.tag_id)

      // Show the result immediately.
      void queryClient.cancelQueries({ queryKey: tagsKey })
      void queryClient.cancelQueries({ queryKey: taskTagsKey })
      if (created.length > 0) {
        queryClient.setQueryData<Tag[]>(tagsKey, (current) => [...(current ?? []), ...created])
      }
      queryClient.setQueryData<TaskTag[]>(taskTagsKey, (current) => [
        ...(current ?? []).filter((link) => link.task_id !== taskId),
        ...wantedIds.map((tagId) => ({ task_id: taskId, tag_id: tagId, user_id: userId, created_at: now })),
      ])

      // Then save, in an order the database accepts: task, then new tags, then the links.
      void (async () => {
        try {
          if (after && !(await after)) return // The task itself failed to save (already reported).

          if (created.length > 0) {
            const { error } = await supabase.from('tags').insert(created.map((tag) => ({ id: tag.id, name: tag.name })))
            if (error) throw error
          }

          const toRemove = before.filter((id) => !wantedIds.includes(id))
          if (toRemove.length > 0) {
            const { error } = await supabase.from('task_tags').delete().eq('task_id', taskId).in('tag_id', toRemove)
            if (error) throw error
          }

          const toAdd = wantedIds.filter((id) => !before.includes(id))
          if (toAdd.length > 0) {
            const { error } = await supabase.from('task_tags').insert(toAdd.map((tagId) => ({ task_id: taskId, tag_id: tagId })))
            if (error) throw error
          }
        } catch {
          show("Couldn't save the tags. Please try again.", 'error')
        } finally {
          // Either way, re-sync with the database so the screen shows what is really saved.
          void queryClient.invalidateQueries({ queryKey: tagsKey })
          void queryClient.invalidateQueries({ queryKey: taskTagsKey })
        }
      })()
    },
    [queryClient, show, tagsKey, taskTagsKey, userId],
  )

  const value = useMemo<TagsContextValue>(
    () => ({ tags, tagsByTask, taskCountByTag, setTaskTags, renameTag, deleteTag }),
    [tags, tagsByTask, taskCountByTag, setTaskTags, renameTag, deleteTag],
  )

  return <TagsContext.Provider value={value}>{children}</TagsContext.Provider>
}

export function useTags(): TagsContextValue {
  const context = useContext(TagsContext)
  if (!context) throw new Error('useTags must be used inside <TagsProvider>')
  return context
}
