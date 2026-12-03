import type { ReactNode } from 'react'

/** A large title in the style of Apple's navigation bars. `actions` sit on the right (or wrap below on phones). */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-1 text-lg text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0 pb-1">{actions}</div>}
    </header>
  )
}
