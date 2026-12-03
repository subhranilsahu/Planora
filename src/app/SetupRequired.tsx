const codeClass = 'rounded bg-sunken px-1 py-0.5 font-mono text-[0.85em] text-ink'

/** Shown instead of the app when the Supabase environment variables are missing or invalid. */
export function SetupRequired({ problems }: { problems: string[] }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <section className="w-full max-w-lg">
        <p className="font-display text-5xl tracking-tight">Planora</p>
        <h1 className="mt-6 text-lg font-semibold">Connect your Supabase project</h1>
        <p className="mt-2 text-ink-muted">Planora needs two environment variables before it can start.</p>

        <ul className="mt-5 space-y-1.5 rounded-card border border-line bg-surface p-4 text-sm">
          {problems.map((problem) => (
            <li key={problem} className="font-mono text-danger">
              {problem}
            </li>
          ))}
        </ul>

        <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-ink-muted">
          <li>
            Copy <code className={codeClass}>.env.example</code> to <code className={codeClass}>.env.local</code>.
          </li>
          <li>Fill in your project URL and anon key (Supabase dashboard, Project Settings, API).</li>
          <li>
            Restart the dev server: press <code className={codeClass}>Ctrl+C</code>, then run{' '}
            <code className={codeClass}>npm run dev</code>.
          </li>
        </ol>
      </section>
    </main>
  )
}
