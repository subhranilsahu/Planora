import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button, Input } from '@/components/ui'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'
import { fieldErrors, forgotSchema } from './schemas'

/** Step 1 of resetting a password: ask for the email and send the link. */
export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(undefined)
    const parsed = forgotSchema.safeParse({ email: email.trim() })
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).email)
      return
    }
    setError(undefined)

    setSubmitting(true)
    const result = await sendPasswordReset(parsed.data.email)
    setSubmitting(false)
    if (result.ok) setSentTo(parsed.data.email)
    else setFormError(result.error)
  }

  const footer = (
    <Link to="/login" className="font-medium text-accent hover:underline">
      Back to log in
    </Link>
  )

  if (sentTo) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle={`If an account exists for ${sentTo}, we sent a link to set a new password.`}
        footer={footer}
      >
        <p className="rounded-card border border-line bg-surface/55 px-4 py-3 text-sm text-ink-muted">
          Nothing after a minute? Check your spam folder, or go back and try again.
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a reset link." footer={footer}>
      <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={error}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  )
}
