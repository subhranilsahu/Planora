import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CloseIcon } from '@/components/icons'
import { cn } from '@/lib/cn'

type Tone = 'default' | 'error'
type ToastItem = { id: number; message: string; tone: Tone }

type ToastApi = {
  /** Show a short message at the bottom of the screen. It disappears after a few seconds. */
  show: (message: string, tone?: Tone) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const VISIBLE_MS = 5000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message: string, tone: Tone = 'default') => {
      const id = nextId.current++
      // Keep at most three on screen: older ones make room for the newest.
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
      window.setTimeout(() => dismiss(id), VISIBLE_MS)
    },
    [dismiss],
  )

  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              role={toast.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className={cn(
                'pointer-events-auto flex max-w-md items-center gap-3 glass-float rounded-control border py-2.5 pl-4 pr-2 text-sm text-ink shadow-float',
                toast.tone === 'error' ? 'border-danger/50' : 'border-line',
              )}
            >
              <span
                aria-hidden
                className={cn('size-2 shrink-0 rounded-full', toast.tone === 'error' ? 'bg-danger' : 'bg-accent')}
              />
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss"
                className="grid size-7 shrink-0 place-items-center rounded-control text-ink-faint hover:bg-sunken hover:text-ink"
              >
                <CloseIcon className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
