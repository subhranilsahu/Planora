import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'planora.theme'

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

// One shared value, so the sidebar switch and the lamp cord always agree.
let current: Theme = readTheme()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function applyTheme(next: Theme) {
  current = next
  const root = document.documentElement
  if (next === 'system') root.removeAttribute('data-theme')
  else root.dataset.theme = next
  try {
    if (next === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Storage unavailable (private mode, blocked): the theme still applies for this visit.
  }
  listeners.forEach((listener) => listener())
}

/**
 * Light / dark / follow-the-system. The choice is remembered in this browser.
 * public/theme-init.js applies the saved theme before the first paint, so there is no flash.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current, () => 'system' as Theme)
  const setTheme = useCallback((next: Theme) => applyTheme(next), [])
  return { theme, setTheme }
}

const darkQuery = '(prefers-color-scheme: dark)'

/** Is the app dark right now, whether chosen directly or because the device is in dark mode? */
export function useIsDark(): boolean {
  const { theme } = useTheme()
  const systemDark = useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(darkQuery)
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
    () => window.matchMedia(darkQuery).matches,
    () => false,
  )
  return theme === 'dark' || (theme === 'system' && systemDark)
}
