import { useEffect, useId, useRef, type ReactNode } from 'react'

export type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  /** Buttons, right-aligned at the bottom. */
  footer?: ReactNode
}

/**
 * Modal dialog built on the browser's native <dialog> element, which already
 * provides focus trapping, the Esc key and a backdrop. Content is only mounted
 * while open, so forms inside start fresh each time.
 */
export function Dialog({ open, onClose, title, description, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the dialog element itself (not its content) means the backdrop was clicked.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="planora-dialog m-auto max-h-[88dvh] w-[min(38rem,calc(100vw-1.5rem))] overflow-auto rounded-card card-gradient border border-line p-0 text-ink shadow-float"
    >
      {open && (
        <div className="p-6 sm:p-8">
          <h2 id={titleId} className="font-display text-2xl">
            {title}
          </h2>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
          {children && <div className="mt-5">{children}</div>}
          {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
