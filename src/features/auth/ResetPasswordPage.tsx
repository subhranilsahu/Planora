import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AppSkeleton } from '@/components/layout/PageSkeleton'
import { Button, Input } from '@/components/ui'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'
import { fieldErrors, resetSchema } from './schemas'

/**
 * Step 2 of resetting a password. Opening the emailed link signs the person in (Supabase does that
 * from the link), so this page just asks for the new password. Without a valid link there is no
 * session, and the page says the link is invalid or expired.
 */
export function ResetPasswordPage() {
  const { state, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)

  if (state.status === 'loading') return <AppSkeleton />

  if (state.status === 'signedOut') {
    return (
      <AuthLayout
        title="Link expired"
        subtitle="This reset link is invalid or has already been used. Request a new one."
        footer={
          <Link to="/login" className="font-medium text-accent hover:underline">
            Back to log in
          </Link>
        }
      >
        <Link
          to="/forgot-password"
          className="inline-flex h-11 w-full items-center justify-center rounded-control bg-accent-fill font-medium text-accent-ink"
        >
          Send a new link
        </Link>
      </AuthLayout>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(undefined)
    const parsed = resetSchema.safeParse({ password })
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).password)
      return
    }
    setError(undefined)

    setSubmitting(true)
    const result = await updatePassword(parsed.data.password)
    if (result.ok) {
      navigate('/inbox', { replace: true })
      return
    }
    setFormError(result.error)
    setSubmitting(false)
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a password you have not used before."
      footer={
        <Link to="/inbox" className="font-medium text-accent hover:underline">
          Skip and go to the app
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          hint="At least 10 characters."
          error={error}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          Update password
        </Button>
      </form>
    </AuthLayout>
  )
}
