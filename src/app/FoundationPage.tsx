import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/cn'

/**
 * Temporary landing page for Phase 0. It does one real job: it proves the app
 * can reach Supabase and that the database schema has been applied.
 * Phase 2 replaces it with the real app shell.
 */

type BackendStatus =
  | { kind: 'ready' }
  | { kind: 'schema-missing' }
  | { kind: 'error'; message: string }

async function checkBackend(): Promise<BackendStatus> {
  // While signed out, Row Level Security returns an empty list with no error, so
  // an error here means the network, the key or the schema is the problem.
  // (A normal GET is used on purpose: HEAD responses have no body, which hides
  // the error details.)
  const { error, status } = await supabase.from('projects').select('id').limit(1)
  if (!error) return { kind: 'ready' }
  // 42501 = "permission denied". While signed out that is exactly what we want:
  // the table exists and anonymous visitors are locked out of it.
  if (error.code === '42501') return { kind: 'ready' }
  if (error.code === 'PGRST205' || error.code === '42P01') return { kind: 'schema-missing' }
  return {
    kind: 'error',
    message:
      error.message ||
      `Request failed (HTTP ${status}). Check the project URL and key, and that 0001_init.sql was run.`,
  }
}

type Tone = 'ok' | 'warn' | 'error' | 'pending'

const dotClass: Record<Tone, string> = {
  ok: 'bg-accent',
  warn: 'bg-p-medium',
  error: 'bg-danger',
  pending: 'bg-ink-faint animate-pulse',
}

function StatusRow({ tone, label, detail }: { tone: Tone; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', dotClass[tone])} />
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{detail}</p>
      </div>
    </li>
  )
}

export function FoundationPage() {
  const query = useQuery({ queryKey: ['backend-status'], queryFn: checkBackend, retry: false })

  let backend: { tone: Tone; detail: string }
  if (query.isPending) {
    backend = { tone: 'pending', detail: 'Checking…' }
  } else if (query.isError) {
    backend = {
      tone: 'error',
      detail: query.error instanceof Error ? query.error.message : 'Could not reach Supabase.',
    }
  } else if (query.data.kind === 'ready') {
    backend = { tone: 'ok', detail: 'Connected, and the database schema is applied.' }
  } else if (query.data.kind === 'schema-missing') {
    backend = {
      tone: 'warn',
      detail: 'Connected, but the tables do not exist yet. Run supabase/migrations/0001_init.sql in the Supabase SQL editor.',
    }
  } else {
    backend = { tone: 'error', detail: query.data.message }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <p className="font-display text-5xl tracking-tight">Planora</p>
        <p className="mt-2 text-ink-muted">The foundation is in place. Features arrive phase by phase.</p>

        <ul className="mt-8 divide-y divide-line rounded-card border border-line bg-surface px-5 shadow-float">
          <StatusRow tone="ok" label="Environment" detail="Supabase URL and key are configured." />
          <StatusRow tone={backend.tone} label="Supabase" detail={backend.detail} />
        </ul>

        <p className="mt-6 flex gap-5 text-sm">
          <Link to="/inbox" className="text-accent hover:underline">
            ← Back to the app
          </Link>
          {import.meta.env.DEV && (
            <Link to="/design" className="text-ink-muted hover:text-ink hover:underline">
              Design system preview
            </Link>
          )}
        </p>
      </motion.section>
    </main>
  )
}
