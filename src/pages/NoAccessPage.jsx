import { Link } from 'react-router-dom'
import { AuthShell, TextLink } from '../ui/AuthShell'
import { useMe, homePath } from '../contexts/MeContext'
import { C } from '../ui/tokens'

/**
 * Signed in, but this page isn't one of yours.
 *
 * Blames nobody and leaks nothing: it doesn't say what was here, only where
 * to go instead. Not wired into the guards yet — they still redirect.
 */
export function NoAccessPage() {
  const { me } = useMe()
  return (
    <AuthShell
      title="This page isn't available to you"
      subtitle="If you think you should be able to see it, ask whoever invited you."
      footer={<TextLink to="/auth/login?state=signed-out">Sign out</TextLink>}
    >
      <Link to={homePath(me)} style={{
        display: 'grid', placeItems: 'center', height: 48, borderRadius: 24,
        background: C.activeText, color: '#fff', textDecoration: 'none',
        fontSize: 16, fontWeight: 500,
      }}>
        Take me home
      </Link>
    </AuthShell>
  )
}
