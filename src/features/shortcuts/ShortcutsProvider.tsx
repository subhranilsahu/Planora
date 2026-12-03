import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useTaskEditor } from '@/features/tasks/TaskEditorProvider'
import { CommandPalette } from './CommandPalette'
import { ShortcutsHelp } from './ShortcutsHelp'
import { GO_SHORTCUTS, isTypingTarget } from './shortcuts'

type ShortcutsApi = {
  openPalette: () => void
  openHelp: () => void
}

const ShortcutsContext = createContext<ShortcutsApi | null>(null)

/** Owns the global keyboard shortcuts, the quick-find palette and the help dialog. */
export function ShortcutsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { openNew } = useTaskEditor()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const paletteOpenRef = useRef(false)
  paletteOpenRef.current = paletteOpen

  useEffect(() => {
    let waitingForSecondKey = false
    let timer: number | undefined
    const reset = () => {
      waitingForSecondKey = false
      window.clearTimeout(timer)
    }

    function onKeyDown(event: KeyboardEvent) {
      const otherDialogOpen = document.querySelector('dialog[open]') !== null

      // Ctrl/Cmd+K works even inside text fields, but never on top of another dialog.
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (otherDialogOpen && !paletteOpenRef.current) return
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return
      if (isTypingTarget(event.target) || otherDialogOpen) return

      if (waitingForSecondKey) {
        const destination = GO_SHORTCUTS.find((shortcut) => shortcut.key === event.key.toLowerCase())
        reset()
        if (destination) {
          event.preventDefault()
          navigate(destination.to)
        }
        return
      }

      if (event.key === 'n') {
        event.preventDefault()
        openNew()
      } else if (event.key === 'g') {
        waitingForSecondKey = true
        timer = window.setTimeout(reset, 1200)
      } else if (event.key === '/') {
        event.preventDefault()
        setPaletteOpen(true)
      } else if (event.key === '?') {
        event.preventDefault()
        setHelpOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(timer)
    }
  }, [navigate, openNew])

  const api = useMemo<ShortcutsApi>(
    () => ({ openPalette: () => setPaletteOpen(true), openHelp: () => setHelpOpen(true) }),
    [],
  )

  return (
    <ShortcutsContext.Provider value={api}>
      {children}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
    </ShortcutsContext.Provider>
  )
}

export function useShortcuts(): ShortcutsApi {
  const context = useContext(ShortcutsContext)
  if (!context) throw new Error('useShortcuts must be used inside <ShortcutsProvider>')
  return context
}
