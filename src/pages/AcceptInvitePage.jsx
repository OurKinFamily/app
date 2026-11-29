import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AuthShell, AuthField, PasswordField, AuthButton, Notice, TextLink } from '../ui/AuthShell'
import { PasswordRules, passwordOk } from '../ui/PasswordRules'
import { LoadingDots } from '../ui/LoadingDots'
import { C } from '../ui/tokens'
import { readInvite, acceptInvite } from '../lib/auth'

/**
 * Where an invitation link lands: say who asked you, then pick a password.
 *
 * The invite is looked up by the token in the URL. A used or cancelled one
 * gets the dead-link page. Invitations don't expire on a timer — a cousin who
 * opens the email in March should still get in — but each works once.
 *
 * The email is shown but not editable — the invitation was for that address,
 * and it's what they'll sign in with, so it's worth seeing written down.
 * Accepting signs them straight in.
 */
export function AcceptInvitePage() {
  const { token } = useParams()
  const [invite, setInvite] = useState(undefined)   // undefined = loading, null = dead link
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    readInvite(token).then(res => { if (live) setInvite(res.ok ? res.data : null) })
    return () => { live = false }
  }, [token])

  if (invite === undefined) return <AuthShell title="One moment…"><LoadingDots /></AuthShell>
  if (invite === null) return <LinkExpired kind="invitation" />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await acceptInvite(token, password)
    if (res.ok) { window.location.assign('/'); return }
    if (res.status === 404) { setInvite(null); return }
    setError(res.error)
    setBusy(false)
  }

  return (
    <AuthShell
      title={invite.name ? `Welcome, ${invite.name}` : 'Welcome'}
      subtitle={`${invite.invited_by || 'The family'} invited you to the family archive. Choose a password and you're in.`}
      footer={<>Already set one up? <TextLink to="/auth/login">Sign in</TextLink></>}
    >
      {error && <Notice>{error}</Notice>}
      <form onSubmit={submit}>
        <AuthField label="Your email" value={invite.email} readOnly
                   hint="You'll sign in with this." />
        <PasswordField label="Choose a password" autoComplete="new-password" autoFocus
                       value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField label="Type it again" autoComplete="new-password"
                       value={confirm} onChange={e => setConfirm(e.target.value)} />
        <PasswordRules password={password} confirm={confirm} />
        <AuthButton disabled={busy || !passwordOk(password, confirm)}>
          {busy ? 'Setting up…' : 'Create my account'}
        </AuthButton>
      </form>
    </AuthShell>
  )
}

/**
 * A link that no longer works. Shared by invitations and password resets.
 *
 * It can't say which — used, cancelled, expired, or mistyped — without telling a
 * stranger whether a token was ever real, so it says what to do instead.
 */
export function LinkExpired({ kind }) {
  const invite = kind === 'invitation'
  return (
    <AuthShell
      title={invite ? "This invitation isn't active" : 'This link has expired'}
      subtitle={invite
        ? "It's already been used, or it was cancelled. If you've set up your account, sign in. Otherwise ask whoever invited you for a new one."
        : 'Reset links work for one hour and only once. You can ask for a new one.'}
      footer={<TextLink to="/auth/login">Back to sign in</TextLink>}
    >
      {!invite && (
        <Link to="/auth/forgot-password" style={{
          display: 'grid', placeItems: 'center', height: 48, borderRadius: 24,
          background: C.activeText, color: '#fff', textDecoration: 'none',
          fontSize: 16, fontWeight: 500,
        }}>
          Send a new link
        </Link>
      )}
    </AuthShell>
  )
}
