import type { AuthError } from '@supabase/supabase-js'

export const GENERIC_AUTH_ERROR = 'Something went wrong. Please try again.'
export const ALREADY_REGISTERED_ERROR = 'An account with this email already exists. Try logging in instead.'

/** Turns Supabase's technical auth errors into messages a person can act on. */
export function friendlyAuthError(error: AuthError): string {
  const message = error.message.toLowerCase()

  if (message.includes('invalid login credentials')) {
    return "That email and password don't match. Check them and try again."
  }
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email first. Check your inbox for the link.'
  }
  if (message.includes('already registered') || message.includes('already been registered')) {
    return ALREADY_REGISTERED_ERROR
  }
  if (error.status === 429 || message.includes('rate limit') || message.includes('too many')) {
    return 'Too many attempts. Please wait a minute and try again.'
  }
  if (error.name === 'AuthRetryableFetchError' || message.includes('failed to fetch')) {
    return "Can't reach the server. Check your internet connection and try again."
  }
  if (message.includes('password')) {
    // Supabase's password messages (too weak, too short) are already clear.
    return error.message
  }
  return GENERIC_AUTH_ERROR
}
