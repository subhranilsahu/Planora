import { useCallback, useState } from 'react'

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

/**
 * Light / dark / follow-the-system. The choice is remembered in this browser.
 * index.html applies the saved theme before the first paint, so there is no flash.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readTheme)

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    const root = document.documentElement
    if (next === 'system') root.removeAttribute('data-theme')
    else root.dataset.theme = next
    try {
      if (next === 'system') localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage unavailable (private mode, blocked): the theme still applies for this visit.
    }
  }, [])

  return { theme, setTheme }
}
