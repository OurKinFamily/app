import { Link } from 'react-router-dom'
import { AuthShell } from '../ui/AuthShell'
import { useMe, homePath } from '../contexts/MeContext'
import { logout } from '../lib/auth'
import { C } from '../ui/tokens'

/**
 * Signed in, but this page isn't one of yours.
 *
 * Blames nobody and leaks nothing: it doesn't say what was here, only where
 * to go instead. Someone with no pages open to them at all (a brand-new
 * account whose role hasn't been filled in) is told that plainly, rather than
 * offered a "home" that would only bring them back here.
 */
export function NoAccessPage() {
  const { me, loading } = useMe()
  const home = homePath(me)
  const nowhere = !loading && home === '/auth/no-access'

  async function signOut() {
    await logout()
    window.location.assign('/auth/login?state=signed-out')
  }

  return (
    <AuthShell
      title={nowhere ? 'Nothing to show you yet' : "This page isn't available to you"}
      subtitle={nowhere
        ? "Your account is set up, but no pages have been opened to it yet. Ask whoever invited you — once they do, they'll appear here."
        : 'If you think you should be able to see it, ask whoever invited you.'}
      footer={
        <button type="button" onClick={signOut} style={{
          border: 0, padding: 0, background: 'none', cursor: 'pointer', font: 'inherit',
          color: 'var(--auth-link, #0b57d0)', textDecoration: 'var(--auth-link-line, none)', fontWeight: 500,
        }}>
          Sign out
        </button>
      }
    >
      {!nowhere && (
        <Link to={home} style={{
          display: 'grid', placeItems: 'center', height: 48, borderRadius: 24,
          background: C.activeText, color: '#fff', textDecoration: 'none',
          fontSize: 16, fontWeight: 500,
        }}>
          Take me home
        </Link>
      )}
    </AuthShell>
  )
}
