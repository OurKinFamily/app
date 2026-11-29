import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Info } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { LoadingDots } from '../ui/LoadingDots'
import { C } from '../ui/tokens'
import { RoleChip } from '../ui/admin/users/UserBits'
import { EntitlementGrid } from '../ui/admin/users/EntitlementGrid'
import { mediaUrl } from '../lib/media'
import { getCatalog, getRole, grantRole, revokeRole } from '../lib/permissions'
import { useToast } from '../components/Toast'

/**
 * One role: what everybody holding it can do.
 *
 * Roles are live — ticking a box here changes it for every member at once,
 * which is the whole point of having them, and why the page says so up top.
 * Each click saves straight away (and is audited). A member's own exceptions,
 * set on their page, still win over this.
 */
export function RolePage() {
  const { name } = useParams()
  const { toast } = useToast()
  const [role, setRole] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    Promise.all([getRole(name), getCatalog()])
      .then(([r, c]) => { setRole(r); setCatalog(c) })
      .catch(e => setError(e.message))
  }, [name])
  useEffect(() => { load() }, [load])

  async function change({ key, scope, revoke }) {
    // Show it at once; put it back if the server says no.
    const before = role.grants
    const grants = { ...before }
    if (revoke) delete grants[key]; else grants[key] = scope ?? null
    setRole({ ...role, grants })
    try {
      if (revoke) await revokeRole(role.id, key); else await grantRole(role.id, key, scope ?? null)
    } catch (e) {
      setRole(r => ({ ...r, grants: before }))
      toast.error(e.message)
    }
  }

  if (error) return <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>
  if (!role || !catalog) return <LoadingDots />
  const n = role.members.length

  return (
    <div style={{ maxWidth: 820 }}>
      <Link to="/admin/roles" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
                                       color: C.muted, textDecoration: 'none', margin: '4px 0 14px' }}>
        <ArrowLeft size={16} /> Roles
      </Link>

      <header style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 style={{ fontSize: 24, fontWeight: 400, margin: 0 }}>{role.name}</h1>
          <RoleChip role={role.name} link={false} />
          <span style={{ fontSize: 13, color: C.muted }}>role</span>
        </div>
        {role.description && <p style={{ margin: '6px 0 0', fontSize: 14, color: C.muted }}>{role.description}</p>}
        {/* TODO(auth): rename / describe / delete a role — needs PATCH and DELETE /admin/roles/{id}. */}
      </header>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <div style={{ display: 'flex' }}>
          {role.members.map((m, i) => (
            <Link key={m.user_id} to={`/admin/users/${m.user_id}`} title={m.name}
                  style={{ marginLeft: i ? -8 : 0, borderRadius: '50%', border: '2px solid #fff', lineHeight: 0 }}>
              <Avatar name={m.name} src={m.avatar ? mediaUrl(m.avatar) : null} size={34} />
            </Link>
          ))}
        </div>
        <span style={{ fontSize: 14 }}>
          {n === 0 ? 'Nobody has this role yet' : `${n} ${n === 1 ? 'person has' : 'people have'} this role`}
        </span>
      </div>

      <div role="note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 14px',
                                marginBottom: 18, borderRadius: 12, background: '#fef7e0', color: '#5f4300',
                                fontSize: 14 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Each change saves right away{n ? ` and applies to all ${n} ${role.name} member${n === 1 ? '' : 's'}` : ''}.
          Anything set on one person's own page still wins over this. (Permissions are stored now; enforcing
          them comes next.)
        </span>
      </div>

      <EntitlementGrid catalog={catalog} mode="role" grants={role.grants} onChange={change} />
    </div>
  )
}
