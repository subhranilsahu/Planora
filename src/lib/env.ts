import * as z from 'zod/mini'

/**
 * Validates the environment variables Planora needs.
 * Vite only exposes variables prefixed with VITE_ to the browser, so only
 * PUBLIC values (the Supabase URL and anon key) may ever be listed here.
 */
const schema = z.object({
  VITE_SUPABASE_URL: z.url({ error: 'is missing or not a valid URL (e.g. https://xxxx.supabase.co)' }),
  VITE_SUPABASE_ANON_KEY: z.string({ error: 'is missing' }).check(z.minLength(1, { error: 'is empty' })),
})

export type EnvResult =
  | { ok: true; env: { supabaseUrl: string; supabaseAnonKey: string } }
  | { ok: false; problems: string[] }

export function readEnv(): EnvResult {
  const parsed = schema.safeParse({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  })

  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((issue) => `${String(issue.path[0])} ${issue.message}`),
    }
  }

  return {
    ok: true,
    env: {
      supabaseUrl: parsed.data.VITE_SUPABASE_URL,
      supabaseAnonKey: parsed.data.VITE_SUPABASE_ANON_KEY,
    },
  }
}
