import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AuthShell, PasswordField, AuthButton, Notice, TextLink } from '../ui/AuthShell'
import { PasswordRules, passwordOk } from '../ui/PasswordRules'
import { LinkExpired } from './AcceptInvitePage'
import { resetPassword } from '../lib/auth'

/**
 * Where a reset link lands: choose a new password. Saving signs out every
 * other device, then sends you to sign in. A used or stale link (the server
 * says 404) gets the dead-link page. The owner's very first password is set
 * here too — the create-owner command hands out a reset link.
 */
export function ResetPasswordPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [dead, setDead] = useState(false)

  if (dead) return <LinkExpired kind="reset" />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await resetPassword(token, password)
    if (res.ok) { navigate('/auth/login?state=reset'); return }
    if (res.status === 404) { setDead(true); return }
    setError(res.error)
    setBusy(false)
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="You'll be signed out everywhere else once it's saved."
      footer={<TextLink to="/auth/login">Back to sign in</TextLink>}
    >
      {error && <Notice>{error}</Notice>}
      <form onSubmit={submit}>
        <PasswordField label="New password" autoComplete="new-password" autoFocus
                       value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField label="Type it again" autoComplete="new-password"
                       value={confirm} onChange={e => setConfirm(e.target.value)} />
        <PasswordRules password={password} confirm={confirm} />
        <AuthButton disabled={busy || !passwordOk(password, confirm)}>
          {busy ? 'Saving…' : 'Save new password'}
        </AuthButton>
      </form>
    </AuthShell>
  )
}
