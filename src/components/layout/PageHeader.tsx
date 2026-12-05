import type { ReactNode } from 'react'

/** A large title in the style of Apple's navigation bars. `actions` sit on the right (or wrap below on phones). */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    // Right padding keeps the title and buttons clear of the lamp cord hanging in the top-right corner.
    // On phones the buttons sit right next to the title; from tablet width they move to the far right.
    <header className="mb-8 flex flex-wrap items-end justify-start gap-x-4 gap-y-3 pr-10 md:justify-between md:gap-x-6 md:pr-8">
      <div className="min-w-0">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-1 text-lg text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0 pb-1">{actions}</div>}
    </header>
  )
}
