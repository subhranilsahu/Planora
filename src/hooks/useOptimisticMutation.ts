import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useToast } from '@/components/ui'

type Options<Item, Vars> = {
  /** The cached list this change applies to, e.g. ['tasks', userId]. */
  queryKey: QueryKey
  /** The Supabase call. Return the query builder as is; it is awaited here. */
  run: (vars: Vars) => PromiseLike<{ error: unknown }>
  /** How the change looks in the list. Applied immediately, before the server answers. */
  apply: (items: Item[], vars: Vars) => Item[]
  /** Shown in a toast if saving fails. */
  failureMessage: string
}

/**
 * Makes a change appear instantly, then saves it in the background.
 * If saving fails, the list goes back to how it was and a message is shown.
 * Either way the list is re-fetched afterwards so it matches the database.
 */
export function useOptimisticMutation<Item, Vars>({ queryKey, run, apply, failureMessage }: Options<Item, Vars>) {
  const queryClient = useQueryClient()
  const { show } = useToast()

  return useMutation<void, unknown, Vars, { previous: Item[] | undefined }>({
    mutationFn: async (vars) => {
      const { error } = await run(vars)
      if (error) throw error
    },
    onMutate: async (vars) => {
      // Stop any in-flight refetch from overwriting the change we are about to show.
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Item[]>(queryKey)
      queryClient.setQueryData<Item[]>(queryKey, (current) => apply(current ?? [], vars))
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
      show(failureMessage, 'error')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
}
