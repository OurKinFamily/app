import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Info } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { C } from '../ui/tokens'
import { RoleChip } from '../ui/admin/users/UserBits'
import { EntitlementGrid } from '../ui/admin/users/EntitlementGrid'
import { ROLES, ROLE_ABOUT } from '../ui/admin/users/entitlementsFixtures'
import { SAMPLE_USERS } from '../ui/admin/users/usersFixtures'

/**
 * One role: what everybody holding it can do.
 *
 * Roles are live — ticking a box here changes it for every member at once,
 * which is the whole point of having them, and why the page says so up top.
 * A member's own exceptions (set on their page) still win over this.
 *
 * DESIGN ONLY: sample data; changes stay in local state.
 */

export function RolePage() {
  const { name = 'family' } = useParams()
  const role = Object.keys(ROLES).find(r => r.toLowerCase() === name.toLowerCase()) || 'Family'
  const members = SAMPLE_USERS.filter(u => u.roles.includes(role))
  const flags = Object.fromEntries(Object.entries(ROLES[role]).map(([f, scope]) => [f, { scope }]))

  return (
    <div style={{ maxWidth: 820 }}>
      <Link to="/admin/roles" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
                                       color: C.muted, textDecoration: 'none', margin: '4px 0 14px' }}>
        <ArrowLeft size={16} /> Roles
      </Link>

      <header style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 style={{ fontSize: 24, fontWeight: 400, margin: 0 }}>{role}</h1>
          <RoleChip role={role} link={false} />
          <span style={{ fontSize: 13, color: C.muted }}>role</span>
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: C.muted }}>{ROLE_ABOUT[role]}</p>
      </header>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <div style={{ display: 'flex' }}>
          {members.map((m, i) => (
            <Link key={m.id} to={`/admin/users/${m.id}`} title={m.name}
                  style={{ marginLeft: i ? -8 : 0, borderRadius: '50%', border: '2px solid #fff', lineHeight: 0 }}>
              <Avatar name={m.name} size={34} />
            </Link>
          ))}
        </div>
        <span style={{ fontSize: 14 }}>
          {members.length} {members.length === 1 ? 'person has' : 'people have'} this role
        </span>
      </div>

      <div role="note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 14px',
                                marginBottom: 18, borderRadius: 12, background: '#fef7e0', color: '#5f4300',
                                fontSize: 14 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Changes here apply to all {members.length} {role} members right away. Anything you've
          set on one person's own page still wins over this.
        </span>
      </div>

      <EntitlementGrid key={role} asRole overrides={flags} />
    </div>
  )
}
