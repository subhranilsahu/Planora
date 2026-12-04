/** "Go to" shortcuts: press G, then the letter. Shared by the hotkeys, the palette and the help dialog. */
export const GO_SHORTCUTS = [
  { key: 'd', label: 'Dashboard', to: '/dashboard' },
  { key: 'i', label: 'Inbox', to: '/inbox' },
  { key: 't', label: 'Today', to: '/today' },
  { key: 'p', label: 'Plan', to: '/plan' },
  { key: 'u', label: 'Upcoming', to: '/upcoming' },
  { key: 'c', label: 'Calendar', to: '/calendar' },
  { key: 's', label: 'Search', to: '/search' },
  { key: 'f', label: 'Completed', to: '/completed' },
  { key: 'l', label: 'Tags', to: '/tags' },
] as const

/** True when the person is typing, so single-letter shortcuts must stay out of the way. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  )
}
