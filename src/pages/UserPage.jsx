import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { LoadingDots } from '../ui/LoadingDots'
import { C } from '../ui/tokens'
import { RoleChip, OwnerBadge, Pill } from '../ui/admin/users/UserBits'
import { mediaUrl } from '../lib/media'
import { getUser, sendPasswordReset, signOutEverywhere, setDisabled } from '../lib/users'
import { useToast } from '../components/Toast'

/**
 * One user: who they are in the tree, then tabs — Activity, Scope (what they
 * can see), Permissions (what they can do), Edits.
 *
 * Real: the account, its devices and permission history (Activity), and the
 * three account actions. Not yet: editing permissions and the edit history —
 * those tabs say so plainly instead of showing sample data.
 *
 * The owner's page has no actions: the owner flag sits above everything and
 * nobody can disable, reset or sign out the owner from here.
 */
export function UserPage() {
  const { id } = useParams()
  const { toast } = useToast()
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)
  const [resetLink, setResetLink] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = useCallback(() => {
    getUser(id).then(setUser).catch(e => setError(e.message))
  }, [id])
  useEffect(() => { load() }, [load])

  async function run(name, fn, done) {
    setBusy(name)
    try { done(await fn()); load() } catch (e) { toast.error(e.message) } finally { setBusy(null) }
  }

  if (error) return <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>
  if (!user) return <LoadingDots />
  const disabled = user.status === 'disabled'
  const first = user.name.split(' ')[0]

  return (
    <div style={{ maxWidth: 1080 }}>
      <Link to="/admin/users" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
                                       color: C.muted, textDecoration: 'none', margin: '4px 0 14px' }}>
        <ArrowLeft size={16} /> Users
      </Link>

      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <Avatar name={user.name} src={user.avatar ? mediaUrl(user.avatar) : null} size={64} />
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <h1 style={{ fontSize: 24, fontWeight: 400, margin: 0 }}>{user.name}</h1>
          <div style={{ fontSize: 14, color: C.muted, marginTop: 2 }}>
            {user.email} ·{' '}
            <Link to={`/people/${user.person_id}/overview`} style={{ color: C.activeText, textDecoration: 'none' }}>
              Person page
            </Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' }}>
            {user.owner ? <OwnerBadge /> : user.roles.map(r => <RoleChip key={r} role={r} />)}
            {!user.owner && user.roles.length === 0 && <span style={{ fontSize: 13, color: C.muted }}>No roles yet</span>}
            {/* TODO(auth): "+ role" — assigning roles needs POST /admin/users/{id}/roles.
                Bring the dashed "+ role" chip back when that exists. */}
            {disabled && <span style={{ fontSize: 13, color: '#a50e0e', marginLeft: 6 }}>Disabled</span>}
          </div>
        </div>
        {!user.owner && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Pill onClick={() => run('reset', () => sendPasswordReset(id), r => setResetLink(r.link))}>
              {busy === 'reset' ? 'Making link…' : 'Send password reset'}
            </Pill>
            <Pill onClick={() => run('out', () => signOutEverywhere(id), () => toast.success(`${first} is signed out everywhere`))}>
              {busy === 'out' ? 'Signing out…' : 'Sign out everywhere'}
            </Pill>
            <Pill danger={!disabled}
                  onClick={() => run('status', () => setDisabled(id, !disabled),
                    () => toast.success(disabled ? `${first} can sign in again` : `${first} is disabled and signed out`))}>
              {busy === 'status' ? '…' : disabled ? 'Re-enable' : 'Disable'}
            </Pill>
          </div>
        )}
      </header>

      {resetLink && <ResetLink link={resetLink} name={first} onDone={() => setResetLink(null)} />}

      {user.owner && (
        <p style={{ margin: '-8px 0 20px', padding: '10px 14px', borderRadius: 12, background: C.surface,
                    fontSize: 14, color: C.muted }}>
          This is the owner account. It can do and see everything, and can't be changed from here.
        </p>
      )}

      <Tabs />
      <Outlet context={{ user }} />
    </div>
  )
}

/** Email isn't wired yet, so a reset link is shown here to send by hand. */
function ResetLink({ link, name, onDone }) {
  const [copied, setCopied] = useState(false)
  return (
    <div style={{ margin: '-8px 0 20px', padding: '12px 14px', borderRadius: 12, background: '#e8f0fe', fontSize: 14 }}>
      <div style={{ marginBottom: 8 }}>
        Send {name} this link to choose a new password. It works once, for an hour.
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <code style={{ flex: 1, fontSize: 12.5, wordBreak: 'break-all' }}>{link}</code>
        <button type="button" aria-label="Copy link"
                onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true))}
                style={{ border: 0, background: 'none', cursor: 'pointer', color: C.activeText }}>
          {copied ? <Check size={18} /> : <Copy size={18} />}
        </button>
        <Pill onClick={onDone}>Done</Pill>
      </div>
    </div>
  )
}

const TABS = [['activity', 'Activity'], ['scope', 'Scope'], ['permissions', 'Permissions'], ['edits', 'Edits']]

function Tabs() {
  return (
    <nav style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${C.border}`, margin: '0 0 20px' }}>
      {TABS.map(([to, label]) => (
        <NavLink key={to} to={to} style={({ isActive }) => ({
          padding: '10px 14px', marginBottom: -1, fontSize: 14, fontWeight: 500, textDecoration: 'none',
          color: isActive ? C.activeText : C.muted,
          borderBottom: `2px solid ${isActive ? C.activeText : 'transparent'}`,
        })}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
