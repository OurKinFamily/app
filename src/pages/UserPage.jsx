import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { C } from '../ui/tokens'
import { RoleChip, OwnerBadge, Pill } from '../ui/admin/users/UserBits'
import { SAMPLE_USERS } from '../ui/admin/users/usersFixtures'
import { USER_DETAIL } from '../ui/admin/users/entitlementsFixtures'

/**
 * One user: who they are in the tree, then tabs — Activity, Permissions, Edits.
 *
 * DESIGN ONLY: sample data; buttons do nothing, checkboxes change local state.
 * The owner's page shows everything ticked and locked — the owner flag skips
 * every check, and nobody can change it from here.
 */
const EMPTY = { relation: null, overrides: {}, filters: [],
                stats: { logins30: 0, edits: 0, favourites: 0, joined: '—' }, recent: [], audit: [] }

export function UserPage() {
  const { id } = useParams()
  const user = SAMPLE_USERS.find(u => u.id === id) || SAMPLE_USERS[3]
  const d = { ...EMPTY, ...USER_DETAIL[user.id] }
  const locked = !!user.owner
  const disabled = user.status === 'disabled'

  return (
    <div style={{ maxWidth: 1080 }}>
      <Link to="/admin/users" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
                                       color: C.muted, textDecoration: 'none', margin: '4px 0 14px' }}>
        <ArrowLeft size={16} /> Users
      </Link>

      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <Avatar name={user.name} size={64} />
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <h1 style={{ fontSize: 24, fontWeight: 400, margin: 0 }}>{user.name}</h1>
          <div style={{ fontSize: 14, color: C.muted, marginTop: 2 }}>
            {user.email}
            {d.relation && <> · {d.relation}</>}
            {' · '}
            <Link to="/people" style={{ color: C.activeText, textDecoration: 'none' }}>Person page</Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' }}>
            {locked ? <OwnerBadge /> : user.roles.map(r => <RoleChip key={r} role={r} />)}
            {!locked && (
              <button type="button" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12,
                       border: `1px dashed ${C.border}`, borderRadius: 10, padding: '1px 8px',
                       background: 'none', color: C.muted, cursor: 'pointer' }}>
                <Plus size={12} /> role
              </button>
            )}
            {disabled && <span style={{ fontSize: 13, color: '#a50e0e', marginLeft: 6 }}>Disabled</span>}
          </div>
        </div>
        {!locked && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Pill>Send password reset</Pill>
            <Pill>Sign out everywhere</Pill>
            <Pill danger={!disabled}>{disabled ? 'Re-enable' : 'Disable'}</Pill>
          </div>
        )}
      </header>

      {locked && (
        <p style={{ margin: '-8px 0 20px', padding: '10px 14px', borderRadius: 12, background: C.surface,
                    fontSize: 14, color: C.muted }}>
          This is the owner account. It can do and see everything, and can't be changed from here.
        </p>
      )}

      <Tabs />
      <Outlet context={{ user, d, locked }} />
    </div>
  )
}

const TABS = [['activity', 'Activity'], ['permissions', 'Permissions'], ['edits', 'Edits']]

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
