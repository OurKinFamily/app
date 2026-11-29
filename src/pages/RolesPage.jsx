import { Link } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { C } from '../ui/tokens'
import { RoleChip } from '../ui/admin/users/UserBits'
import { card } from '../ui/admin/users/userStyles'
import { ENTITLEMENT_GROUPS, ROLES, ROLE_ABOUT } from '../ui/admin/users/entitlementsFixtures'
import { SAMPLE_USERS } from '../ui/admin/users/usersFixtures'

/**
 * Every role, who holds it, and how much it grants.
 *
 * Roles are bundles of entitlements, live: change one and everybody holding
 * it changes. Code never checks a role's name — only the entitlements inside —
 * so adding a role here needs no code at all.
 *
 * DESIGN ONLY: sample data; "Add role" does nothing yet.
 */
const TOTAL = ENTITLEMENT_GROUPS.reduce((n, g) => n + g.items.length, 0)

export function RolesPage() {
  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 6px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>Roles</h1>
        <span style={{ fontSize: 13, color: C.muted }}>sample data</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          height: 40, padding: '0 18px', borderRadius: 20, border: 0, cursor: 'pointer',
          font: 'inherit', fontSize: 14, fontWeight: 500, background: C.activeText, color: '#fff',
        }}>
          <Plus size={18} />
          Add role
        </button>
      </div>
      <p style={{ margin: '0 0 20px', fontSize: 14, color: C.muted }}>
        A role is a starting set of permissions. Change a role and everyone in it changes with it.
      </p>

      <div style={{ ...card, overflow: 'hidden' }}>
        {Object.keys(ROLES).map((role, i) => {
          const members = SAMPLE_USERS.filter(u => u.roles.includes(role))
          const granted = Object.keys(ROLES[role]).length
          return (
            // Content wraps inside its own box; the chevron stays pinned right.
            <Link key={role} to={`/admin/roles/${role.toLowerCase()}`} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '14px 16px', color: 'inherit', textDecoration: 'none',
              borderTop: i ? `1px solid ${C.border}` : 0,
            }}>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap',
                            alignItems: 'center', gap: '8px 18px' }}>
              <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                <RoleChip role={role} link={false} />
                <div style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>{ROLE_ABOUT[role]}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '0 0 190px' }}>
                <span style={{ display: 'flex' }}>
                  {members.slice(0, 4).map((m, j) => (
                    <span key={m.id} style={{ marginLeft: j ? -8 : 0, borderRadius: '50%',
                                              border: '2px solid #fff', lineHeight: 0 }}>
                      <Avatar name={m.name} size={28} />
                    </span>
                  ))}
                </span>
                <span style={{ fontSize: 13, color: C.muted }}>
                  {members.length} {members.length === 1 ? 'person' : 'people'}
                </span>
              </div>
              <div style={{ flex: '0 0 130px', fontSize: 13, color: C.muted }}>
                {granted} of {TOTAL} permissions
              </div>
              </div>
              <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
