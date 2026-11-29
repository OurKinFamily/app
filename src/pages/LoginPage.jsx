import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AuthShell, AuthField, PasswordField, AuthButton, Notice, TextLink } from '../ui/AuthShell'

/**
 * Sign in with email and password.
 *
 * Not wired to anything yet — the button does nothing. `?state=` previews the
 * other faces of the page while the design settles:
 *   error       wrong email or password
 *   locked      too many tries
 *   signed-out  arrived here from "Sign out"
 *   reset       arrived here after setting a new password
 *
 * The wrong-password message never says which half was wrong. Saying "no
 * account with that email" tells a stranger who is in the family.
 */
const NOTICES = {
  error: ['error', "That email and password don't match. Check both and try again."],
  locked: ['error', 'Too many tries. Wait 15 minutes, or reset your password below.'],
  'signed-out': ['ok', "You're signed out."],
  reset: ['ok', 'Your password is changed. Sign in with the new one.'],
}

export function LoginPage() {
  const [params] = useSearchParams()
  const notice = NOTICES[params.get('state')]
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back to the family archive."
      footer="New here? You'll need an invitation from the family — check your email for one."
    >
      {notice && <Notice tone={notice[0]}>{notice[1]}</Notice>}
      <form onSubmit={e => e.preventDefault()}>
        <AuthField label="Email" type="email" autoComplete="email" autoFocus
                   value={email} onChange={e => setEmail(e.target.value)} />
        <PasswordField label="Password" autoComplete="current-password"
                       value={password} onChange={e => setPassword(e.target.value)} />
        <div style={{ textAlign: 'right', margin: '-8px 0 18px', fontSize: 14 }}>
          <TextLink to="/auth/forgot-password">Forgot password?</TextLink>
        </div>
        <AuthButton disabled={!email || !password}>Sign in</AuthButton>
      </form>
    </AuthShell>
  )
}
