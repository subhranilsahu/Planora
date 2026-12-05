import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button, Input } from '@/components/ui'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'
import { GuestButton } from './GuestButton'
import { fieldErrors, loginSchema } from './schemas'

export function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(undefined)

    const parsed = loginSchema.safeParse({ email: email.trim(), password })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setErrors({})

    setSubmitting(true)
    const result = await signIn(parsed.data.email, parsed.data.password)
    // On success the route guard moves us to the app, so only failures need handling here.
    if (!result.ok) {
      setFormError(result.error)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to pick up where you left off."
      footer={
        <>
          New to Planora?{' '}
          <Link to="/signup" className="font-medium text-accent hover:underline">
            Create an account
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
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link to="/forgot-password" className="-mt-1 justify-self-end text-sm font-medium text-accent hover:underline">
          Forgot password?
        </Link>
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          Log in
        </Button>
      </form>
      <GuestButton />
    </AuthLayout>
  )
}
