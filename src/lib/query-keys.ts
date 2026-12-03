/** Cache keys for server data. Each includes the user id, so accounts never share cached data. */
export const queryKeys = {
  tasks: (userId: string) => ['tasks', userId] as const,
  projects: (userId: string) => ['projects', userId] as const,
  tags: (userId: string) => ['tags', userId] as const,
  taskTags: (userId: string) => ['task-tags', userId] as const,
}
