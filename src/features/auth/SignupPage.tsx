import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button, Input } from '@/components/ui'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'
import { GuestButton } from './GuestButton'
import { fieldErrors, signupSchema } from './schemas'

export function SignupPage() {
  const { signUp } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  /** Set when the account was created but the email still has to be confirmed. */
  const [confirmEmailFor, setConfirmEmailFor] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(undefined)

    const parsed = signupSchema.safeParse({ displayName: displayName.trim(), email: email.trim(), password })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setErrors({})

    setSubmitting(true)
    const result = await signUp(parsed.data)
    if (!result.ok) {
      setFormError(result.error)
      setSubmitting(false)
      return
    }
    if (result.needsConfirmation) {
      setConfirmEmailFor(parsed.data.email)
      setSubmitting(false)
    }
    // Otherwise a session already exists and the route guard moves us into the app.
  }

  if (confirmEmailFor) {
    return (
      <AuthLayout
        variant="blue"
        title="Check your inbox"
        subtitle={`We sent a confirmation link to ${confirmEmailFor}. Open it to finish creating your account.`}
        footer={
          <>
            Already confirmed?{' '}
            <Link to="/login" className="font-medium text-accent hover:underline">
              Log in
            </Link>
          </>
        }
      >
        <p className="rounded-card border border-line bg-surface/55 px-4 py-3 text-sm text-ink-muted">
          Nothing there after a minute? Check your spam folder.
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      variant="blue"
      title="Create your account"
      subtitle="A calm place to plan your days."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <Input
          label="Name (optional)"
          autoComplete="name"
          value={displayName}
          error={errors.displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          hint="At least 10 characters."
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          Create account
        </Button>
      </form>
      <GuestButton />
    </AuthLayout>
  )
}
