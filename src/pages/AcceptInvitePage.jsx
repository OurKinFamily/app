import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { C } from '../ui/tokens'
import { AuthShell, AuthField, PasswordField, AuthButton, TextLink } from '../ui/AuthShell'
import { PasswordRules, passwordOk } from '../ui/PasswordRules'

/**
 * Where an invitation link lands: say who asked you, then pick a password.
 *
 * Not wired yet. The invite below is a stand-in for what the api will return
 * for the token in the URL. `?state=expired` previews a used or cancelled one.
 * Invitations don't expire on a timer -- a cousin who opens the email in March
 * should still get in -- but each works once and can be cancelled.
 *
 * The email is shown but not editable — the invitation was for that address,
 * and it is what they'll sign in with, so it's worth seeing written down.
 */
const SAMPLE_INVITE = { name: 'Patty', email: 'patty@example.com', invitedBy: 'Stephen' }

export function AcceptInvitePage() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  if (params.get('state') === 'expired') return <LinkExpired kind="invitation" />

  const invite = SAMPLE_INVITE
  return (
    <AuthShell
      title={`Welcome, ${invite.name}`}
      subtitle={`${invite.invitedBy} invited you to the family archive. Choose a password and you're in.`}
      footer={<>Already set one up? <TextLink to="/auth/login">Sign in</TextLink></>}
    >
      <form onSubmit={e => e.preventDefault()}>
        <AuthField label="Your email" value={invite.email} readOnly
                   hint="You'll sign in with this." />
        <PasswordField label="Choose a password" autoComplete="new-password" autoFocus
                       value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField label="Type it again" autoComplete="new-password"
                       value={confirm} onChange={e => setConfirm(e.target.value)} />
        <PasswordRules password={password} confirm={confirm} />
        <AuthButton disabled={!passwordOk(password, confirm)}>Create my account</AuthButton>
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
