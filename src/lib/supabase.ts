import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { readEnv } from './env'

const result = readEnv()

// main.tsx only loads the app when env is valid, so this should never throw
// in practice. It is a safety net with a message that says what to do.
if (!result.ok) {
  throw new Error(`Supabase is not configured: ${result.problems.join('; ')}. See .env.example.`)
}

/**
 * The single Supabase client for the whole app.
 * It uses the public anon key; what a user can read or write is enforced by
 * Row Level Security policies in the database (see supabase/migrations).
 */
export const supabase = createClient<Database>(result.env.supabaseUrl, result.env.supabaseAnonKey)
