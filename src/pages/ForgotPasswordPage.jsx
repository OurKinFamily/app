import { useState } from 'react'
import { AuthShell, AuthField, AuthButton, TextLink } from '../ui/AuthShell'

/**
 * Ask for a reset link.
 *
 * Not wired yet: pressing the button only flips to the "check your email" face.
 *
 * That face reads the same whether or not the address has an account. Saying
 * "no account found" would let anyone test which emails are in the family.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={`If ${email} has an account, a link to set a new password is on its way. It works for one hour.`}
        footer={<TextLink to="/auth/login">Back to sign in</TextLink>}
      >
        <p style={{ margin: 0, fontSize: 15 }}>
          Nothing after a few minutes? Look in your spam or junk folder, or{' '}
          <button type="button" onClick={() => setSent(false)} style={{
            border: 0, padding: 0, background: 'none', font: 'inherit',
            color: '#0b57d0', fontWeight: 500, cursor: 'pointer',
          }}>
            try again
          </button>.
        </p>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Type the email you sign in with and we'll send you a link to choose a new one."
      footer={<>Remembered it? <TextLink to="/auth/login">Sign in</TextLink></>}
    >
      <form onSubmit={e => { e.preventDefault(); if (email) setSent(true) }}>
        <AuthField label="Email" type="email" autoComplete="email" autoFocus
                   value={email} onChange={e => setEmail(e.target.value)} />
        <AuthButton disabled={!email}>Send me a link</AuthButton>
      </form>
    </AuthShell>
  )
}
