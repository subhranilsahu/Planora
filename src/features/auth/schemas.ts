import { z } from 'zod'

const email = z.email({ error: 'Enter a valid email address.' })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Enter your password.' }),
})

export const signupSchema = z.object({
  displayName: z.string().max(60, { error: 'Keep your name under 60 characters.' }),
  email,
  // Supabase hashes with bcrypt, which only reads the first 72 characters.
  password: z
    .string()
    .min(10, { error: 'Use at least 10 characters.' })
    .max(72, { error: 'Use 72 characters or fewer.' }),
})

export const forgotSchema = z.object({ email })

export const renameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { error: 'Enter a name.' })
    .max(60, { error: 'Keep your name under 60 characters.' }),
})

export const resetSchema = z.object({ password: signupSchema.shape.password })

/** First error message per field, e.g. { email: 'Enter a valid email address.' }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0])
    if (!(key in result)) result[key] = issue.message
  }
  return result
}
