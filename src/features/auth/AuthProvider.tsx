import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { ALREADY_REGISTERED_ERROR, GENERIC_AUTH_ERROR, friendlyAuthError } from './authErrors'

type AuthState = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; user: User }

export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; error: string }

type AuthContextValue = {
  state: AuthState
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (input: { email: string; password: string; displayName: string }) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Keeps track of who is signed in. Supabase stores the session in the browser
 * and refreshes it automatically, so a returning visitor is signed in again
 * without doing anything.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setState(data.session ? { status: 'signedIn', user: data.session.user } : { status: 'signedOut' })
      })
      .catch(() => {
        if (active) setState({ status: 'signedOut' })
      })

    // Fires on sign in, sign out and token refresh. Keep this callback synchronous.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: 'signedIn', user: session.user } : { status: 'signedOut' })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback<AuthContextValue['signIn']>(async (email, password) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return error ? { ok: false, error: friendlyAuthError(error) } : { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const signUp = useCallback<AuthContextValue['signUp']>(async ({ email, password, displayName }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // The database trigger copies this into the user's profile.
          data: displayName ? { display_name: displayName } : {},
          emailRedirectTo: window.location.origin,
        },
      })
      if (error) return { ok: false, error: friendlyAuthError(error) }

      // With email confirmation on, Supabase hides existing accounts by returning
      // a user that has no identities instead of an error.
      if (data.user && data.user.identities?.length === 0) return { ok: false, error: ALREADY_REGISTERED_ERROR }

      // No session yet means the person must click the link in the confirmation email first.
      return { ok: true, needsConfirmation: !data.session }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const value = useMemo(() => ({ state, signIn, signUp, signOut }), [state, signIn, signUp, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

/** The signed-in user. Only call this below <RequireAuth>, where a user is guaranteed. */
export function useUser(): User {
  const { state } = useAuth()
  if (state.status !== 'signedIn') throw new Error('useUser must be used while signed in')
  return state.user
}
