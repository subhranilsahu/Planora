import { useCallback, useState } from 'react'

/** The original Planora blue. */
export const DEFAULT_HUE = 211

const STORAGE_KEY = 'planora.hue'

function readHue(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const value = Number(raw)
    return raw !== null && value >= 0 && value <= 360 ? value : DEFAULT_HUE
  } catch {
    return DEFAULT_HUE
  }
}

/**
 * The accent colour, stored as one hue. The CSS builds every accent shade
 * (light and dark mode) from the --hue variable, so setting it here recolours
 * the whole app. index.html applies the saved hue before first paint.
 */
export function useAccent() {
  const [hue, setHueState] = useState(readHue)

  const setHue = useCallback((next: number) => {
    const value = Math.round(((next % 360) + 360) % 360)
    setHueState(value)
    document.documentElement.style.setProperty('--hue', String(value))
    try {
      localStorage.setItem(STORAGE_KEY, String(value))
    } catch {
      // Storage unavailable: the colour still applies for this visit.
    }
  }, [])

  const reset = useCallback(() => {
    setHueState(DEFAULT_HUE)
    document.documentElement.style.removeProperty('--hue')
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // See above.
    }
  }, [])

  return { hue, setHue, reset }
}
