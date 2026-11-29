import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { Field } from '../ui/Field'
import { LoadingDots } from '../ui/LoadingDots'
import { Modal } from '../ui/Modal'
import { C } from '../ui/tokens'
import { Pill, RoleChip } from '../ui/admin/users/UserBits'
import { card } from '../ui/admin/users/userStyles'
import { mediaUrl } from '../lib/media'
import { createRole, getRoles } from '../lib/permissions'

/**
 * Every role, who holds it, and how much it grants.
 *
 * Roles are bundles of entitlements, live: change one and everybody holding
 * it changes. Code never checks a role's name — only the entitlements inside —
 * so adding a role needs no code at all.
 */
export function RolesPage() {
  const [roles, setRoles] = useState(null)
  const [error, setError] = useState(null)
  const [adding, setAdding] = useState(false)
  const load = useCallback(() => { getRoles().then(setRoles).catch(e => setError(e.message)) }, [])
  useEffect(() => { load() }, [load])

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 6px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>Roles</h1>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => setAdding(true)} style={{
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

      {adding && <AddRole onClose={() => setAdding(false)} />}
      {error && <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>}
      {!roles && !error && <LoadingDots />}
      {roles && (
        <div style={{ ...card, overflow: 'hidden' }}>
          {roles.map((role, i) => (
            // Content wraps inside its own box; the chevron stays pinned right.
            <Link key={role.id} to={`/admin/roles/${role.name.toLowerCase()}`} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '14px 16px', color: 'inherit', textDecoration: 'none',
              borderTop: i ? `1px solid ${C.border}` : 0,
            }}>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 18px' }}>
                <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                  <RoleChip role={role.name} link={false} />
                  {role.description && <div style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>{role.description}</div>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '0 0 190px' }}>
                  <span style={{ display: 'flex' }}>
                    {role.members.slice(0, 4).map((m, j) => (
                      <span key={m.user_id} style={{ marginLeft: j ? -8 : 0, borderRadius: '50%',
                                                     border: '2px solid #fff', lineHeight: 0 }}>
                        <Avatar name={m.name} src={m.avatar ? mediaUrl(m.avatar) : null} size={28} />
                      </span>
                    ))}
                  </span>
                  <span style={{ fontSize: 13, color: C.muted }}>
                    {/* Everyone: every account has it, so no members to list. */}
                    {role.everyone ? 'Every account'
                      : `${role.members.length} ${role.members.length === 1 ? 'person' : 'people'}`}
                  </span>
                </div>
                <div style={{ flex: '0 0 130px', fontSize: 13, color: C.muted }}>
                  {role.grants} of {role.total} permissions
                </div>
              </div>
              <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

/** A name and a line on what it's for; it opens empty, ready to tick. */
function AddRole({ onClose }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState(null)
  async function save() {
    if (!name.trim()) return
    try {
      const r = await createRole(name.trim(), description.trim())
      navigate(`/admin/roles/${r.name.toLowerCase()}`)
    } catch (e) { setError(e.message) }
  }
  return (
    <Modal title="Add a role" onClose={onClose}
           footer={<><Pill onClick={onClose}>Cancel</Pill><Pill primary onClick={save}>Add role</Pill></>}>
      {error && <p role="alert" style={{ margin: '0 0 12px', color: '#a50e0e', fontSize: 13.5 }}>{error}</p>}
      <Field label="Name" value={name} onChange={setName} autoFocus placeholder="e.g. Grandparents" onEnter={save} />
      <Field label="What it's for" optional value={description} onChange={setDescription}
             placeholder="One line about who gets it" onEnter={save} />
    </Modal>
  )
}
