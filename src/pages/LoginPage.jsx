import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AuthShell, AuthField, PasswordField, AuthButton, Notice, TextLink } from '../ui/AuthShell'
import { login } from '../lib/auth'

/**
 * Sign in with email and password.
 *
 * `?state=` carries news from the page that sent you here:
 *   signed-out  from "Sign out"
 *   reset       after choosing a new password
 * `?next=` is where to go afterwards (defaults to home).
 *
 * The wrong-password message comes from the server and never says which half
 * was wrong: "no account with that email" would tell a stranger who's in the
 * family. Signing in reloads the app rather than navigating, so everything
 * that asked "who is this?" before sign-in asks again.
 */
const NOTICES = {
  'signed-out': "You're signed out.",
  reset: 'Your password is changed. Sign in with the new one.',
}

export function LoginPage() {
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const notice = !error && NOTICES[params.get('state')]

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await login(email, password)
    if (res.ok) {
      const next = params.get('next')
      window.location.assign(next && next.startsWith('/') && !next.startsWith('//') ? next : '/')
      return
    }
    setError(res.error)
    setBusy(false)
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back to the family archive."
      footer="New here? You'll need an invitation from the family — check your email for one."
    >
      {error && <Notice>{error}</Notice>}
      {notice && <Notice tone="ok">{notice}</Notice>}
      <form onSubmit={submit}>
        <AuthField label="Email" type="email" autoComplete="email" autoFocus
                   value={email} onChange={e => setEmail(e.target.value)} />
        <PasswordField label="Password" autoComplete="current-password"
                       value={password} onChange={e => setPassword(e.target.value)} />
        <div style={{ textAlign: 'right', margin: '-8px 0 18px', fontSize: 14 }}>
          <TextLink to="/auth/forgot-password">Forgot password?</TextLink>
        </div>
        <AuthButton disabled={busy || !email || !password}>{busy ? 'Signing in…' : 'Sign in'}</AuthButton>
      </form>
    </AuthShell>
  )
}
