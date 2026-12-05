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
  /** Emails a link that opens /reset-password. */
  sendPasswordReset: (email: string) => Promise<AuthResult>
  /** Sets a new password for the signed-in user (used right after opening the reset link). */
  updatePassword: (password: string) => Promise<AuthResult>
  /** Permanently deletes the account and all its data, then signs out on this device. */
  deleteAccount: () => Promise<AuthResult>
  /** Starts an anonymous account with no email or password. Its data stays tied to this browser. */
  signInAsGuest: () => Promise<AuthResult>
  /** Changes the name shown in the sidebar. */
  updateDisplayName: (name: string) => Promise<AuthResult>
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

  const sendPasswordReset = useCallback<AuthContextValue['sendPasswordReset']>(async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      return error ? { ok: false, error: friendlyAuthError(error) } : { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const updatePassword = useCallback<AuthContextValue['updatePassword']>(async (password) => {
    try {
      const { error } = await supabase.auth.updateUser({ password })
      return error ? { ok: false, error: friendlyAuthError(error) } : { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const deleteAccount = useCallback<AuthContextValue['deleteAccount']>(async () => {
    try {
      // A database function deletes the auth user; every table cascades from it.
      const { error } = await supabase.rpc('delete_my_account')
      if (error) return { ok: false, error: 'Could not delete your account. Please try again.' }
      // The user no longer exists on the server, so only clear this device.
      await supabase.auth.signOut({ scope: 'local' })
      return { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const signInAsGuest = useCallback<AuthContextValue['signInAsGuest']>(async () => {
    try {
      // Needs "Allow anonymous sign-ins" on in the Supabase dashboard.
      const { error } = await supabase.auth.signInAnonymously()
      return error ? { ok: false, error: 'Guest mode is not available right now.' } : { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const updateDisplayName = useCallback<AuthContextValue['updateDisplayName']>(async (name) => {
    try {
      // The signed-in user updates in place through onAuthStateChange, so the sidebar follows.
      const { error } = await supabase.auth.updateUser({ data: { display_name: name } })
      return error ? { ok: false, error: 'Could not save your name. Please try again.' } : { ok: true }
    } catch {
      return { ok: false, error: GENERIC_AUTH_ERROR }
    }
  }, [])

  const value = useMemo(
    () => ({
      state,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      updatePassword,
      deleteAccount,
      signInAsGuest,
      updateDisplayName,
    }),
    [state, signIn, signUp, signOut, sendPasswordReset, updatePassword, deleteAccount, signInAsGuest, updateDisplayName],
  )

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
