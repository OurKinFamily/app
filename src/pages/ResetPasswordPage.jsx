import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AuthShell, PasswordField, AuthButton, TextLink } from '../ui/AuthShell'
import { PasswordRules, passwordOk } from '../ui/PasswordRules'
import { LinkExpired } from './AcceptInvitePage'

/**
 * Where a reset link lands: choose a new password.
 *
 * Not wired yet. `?state=expired` previews a used or stale link. Once wired,
 * saving here signs out every other device, then sends you to sign in.
 */
export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  if (params.get('state') === 'expired') return <LinkExpired kind="reset" />

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="You'll be signed out everywhere else once it's saved."
      footer={<TextLink to="/auth/login">Back to sign in</TextLink>}
    >
      <form onSubmit={e => e.preventDefault()}>
        <PasswordField label="New password" autoComplete="new-password" autoFocus
                       value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField label="Type it again" autoComplete="new-password"
                       value={confirm} onChange={e => setConfirm(e.target.value)} />
        <PasswordRules password={password} confirm={confirm} />
        <AuthButton disabled={!passwordOk(password, confirm)}>Save new password</AuthButton>
      </form>
    </AuthShell>
  )
}
