import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button, Checkbox, Dialog, EmptyState, Input, PriorityMark, Textarea } from '@/components/ui'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/cn'
import type { TaskPriority } from '@/types/database'

/**
 * Developer-only component gallery (available at /design while running `npm run dev`).
 * It shows every design-system piece in one place, in light and dark.
 */

const priorities: TaskPriority[] = ['none', 'low', 'medium', 'high']

const swatches = [
  ['canvas', 'bg-canvas'],
  ['surface', 'bg-surface'],
  ['sunken', 'bg-sunken'],
  ['line', 'bg-line'],
  ['ink', 'bg-ink'],
  ['ink-muted', 'bg-ink-muted'],
  ['ink-faint', 'bg-ink-faint'],
  ['accent', 'bg-accent'],
  ['accent-soft', 'bg-accent-soft'],
  ['danger', 'bg-danger'],
  ['p-low', 'bg-p-low'],
  ['p-medium', 'bg-p-medium'],
  ['p-high', 'bg-p-high'],
] as const

const sampleTasks: Array<{ id: string; title: string; priority: TaskPriority; due: string }> = [
  { id: 'a', title: 'Review quarterly goals', priority: 'high', due: 'Today' },
  { id: 'b', title: 'Book dentist appointment', priority: 'none', due: 'Tomorrow' },
  { id: 'c', title: 'Draft project proposal', priority: 'medium', due: 'Fri' },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="mb-5 text-xs font-medium uppercase tracking-wider text-ink-muted">{title}</h2>
      {children}
    </section>
  )
}

export function DesignPreview() {
  const { theme, setTheme } = useTheme()
  const [done, setDone] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)

  function simulateSave() {
    setSaving(true)
    window.setTimeout(() => setSaving(false), 1500)
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/" className="text-sm text-ink-muted hover:text-ink">
            ← Back
          </Link>
          <h1 className="mt-3 font-display text-5xl tracking-tight">Design system</h1>
          <p className="mt-1 text-ink-muted">Every building block of Planora, in one place.</p>
        </div>
        <div role="group" aria-label="Theme" className="flex gap-1 rounded-control border border-line bg-surface p-1">
          {(['system', 'light', 'dark'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTheme(option)}
              aria-pressed={theme === option}
              className={cn(
                'rounded-[6px] px-3 py-1 text-[13px] font-medium capitalize transition-colors duration-150',
                theme === option ? 'bg-sunken text-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-10">
        <Section title="Typography">
          <p className="font-display text-4xl tracking-tight">Plan the day, calmly.</p>
          <p className="mt-3 text-[15px]">Body text in Geist. Readable, quiet, and out of the way.</p>
          <p className="mt-1 text-sm text-ink-muted">Secondary text for descriptions and metadata.</p>
          <p className="mt-1 text-[13px] text-ink-faint tabular-nums">Due 12 Dec · 09:30 · 1,234 completed</p>
        </Section>

        <Section title="Colour">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {swatches.map(([name, swatchClass]) => (
              <div key={name}>
                <div className={cn('h-10 rounded-control border border-line', swatchClass)} />
                <p className="mt-1.5 text-[12px] text-ink-muted">{name}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button disabled>Disabled</Button>
            <Button loading={saving} onClick={simulateSave}>
              {saving ? 'Saving' : 'Click to load'}
            </Button>
          </div>
        </Section>

        <Section title="Fields">
          <div className="grid gap-5">
            <Input label="Task" placeholder="What needs doing?" hint="Keep it short and clear." />
            <Input label="Task" defaultValue="" placeholder="What needs doing?" error="Give your task a title." />
            <Textarea label="Notes" placeholder="Add details, links or context…" />
          </div>
        </Section>

        <Section title="Task rows">
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {sampleTasks.map((task) => {
              const checked = done[task.id] ?? false
              return (
                <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                  <Checkbox
                    label={`Complete: ${task.title}`}
                    checked={checked}
                    onCheckedChange={(next) => setDone((prev) => ({ ...prev, [task.id]: next }))}
                  />
                  <span
                    className={cn(
                      'flex-1 transition-colors duration-200',
                      checked && 'text-ink-faint line-through decoration-ink-faint/60',
                    )}
                  >
                    {task.title}
                  </span>
                  <PriorityMark priority={task.priority} />
                  <span className="text-[13px] text-ink-muted tabular-nums">{task.due}</span>
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex flex-wrap gap-4">
            {priorities.map((priority) => (
              <PriorityMark key={priority} priority={priority} showLabel />
            ))}
          </div>
        </Section>

        <Section title="Dialog">
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Dialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            title="Delete this task?"
            description="This can't be undone."
            footer={
              <>
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button variant="danger" onClick={() => setDialogOpen(false)}>
                  Delete
                </Button>
              </>
            }
          />
        </Section>

        <Section title="Empty state">
          <div className="rounded-card border border-dashed border-line">
            <EmptyState
              icon={
                <svg viewBox="0 0 24 24" fill="none" className="size-6" aria-hidden>
                  <path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
              title="All clear for today"
              description="Nothing due. Enjoy the quiet, or add something for later."
              action={<Button variant="secondary">Add a task</Button>}
            />
          </div>
        </Section>
      </div>
    </main>
  )
}
