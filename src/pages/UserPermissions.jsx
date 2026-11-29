import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Check } from 'lucide-react'
import { C } from '../ui/tokens'
import { LoadingDots } from '../ui/LoadingDots'
import { card } from '../ui/admin/users/userStyles'
import { EntitlementGrid } from '../ui/admin/users/EntitlementGrid'
import { VisibilityPanel } from '../ui/admin/users/VisibilityPanel'
import {
  addFilter, addUserRole, clearOverride, getCatalog, getRoles, getUserPermissions,
  removeFilter, removeUserRole, setOverride,
} from '../lib/permissions'
import { useToast } from '../components/Toast'

/**
 * Everything this person can see and do, in the order it applies:
 *   0. their roles (live bundles — the starting point)
 *   1. what they can see (visibility rules)
 *   2. what they can do with it (entitlements; their exceptions beat the roles)
 *
 * Every click saves straight away and lands in their permission history.
 * Stored only — enforcing these across the app is the next phase, and the
 * banner says so, so nobody mistakes a tick here for a lock.
 */
export function UserPermissions() {
  const { user } = useOutletContext()
  const { toast } = useToast()
  const [perms, setPerms] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [roles, setRoles] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    Promise.all([getUserPermissions(user.id), getCatalog(), getRoles()])
      .then(([p, c, r]) => { setPerms(p); setCatalog(c); setRoles(r) })
      .catch(e => setError(e.message))
  }, [user.id])
  useEffect(() => { load() }, [load])

  // Save, then re-read: role grants and overrides interact, so the server's
  // view is the one to show.
  async function save(fn) {
    try { await fn(); load(); return true } catch (e) { toast.error(e.message); return false }
  }

  if (error) return <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>
  if (!perms || !catalog || !roles) return <LoadingDots />
  const mine = new Set(perms.roles.map(r => r.id))

  return (
    <div style={{ maxWidth: 820 }}>
      {!user.owner && (
        <p style={{ margin: '0 0 18px', padding: '10px 14px', borderRadius: 12, background: '#fef7e0',
                    color: '#5f4300', fontSize: 14 }}>
          Changes save right away and are kept in their history. They aren't enforced across the app yet —
          that's the next step.
        </p>
      )}

      {!user.owner && (
        <>
          <Heading title="Roles" hint={<>A starting set of permissions. Change a role on its own page and everyone
            in it changes. <Link to="/admin/roles" style={{ color: C.activeText, textDecoration: 'none' }}>All roles</Link></>} />
          <div style={{ ...card, padding: 14, marginBottom: 22, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {roles.length === 0 && <span style={{ fontSize: 14, color: C.muted }}>No roles exist yet.</span>}
            {roles.map(r => {
              const on = mine.has(r.id)
              return (
                <button key={r.id} type="button" aria-pressed={on}
                        onClick={() => save(() => (on ? removeUserRole(user.id, r.id) : addUserRole(user.id, r.id)))}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px',
                          borderRadius: 16, cursor: 'pointer', font: 'inherit', fontSize: 13.5, fontWeight: 500,
                          border: `1px solid ${on ? C.activeText : C.border}`,
                          background: on ? C.activeBg : C.bg, color: on ? C.activeText : C.text,
                        }}>
                  {on && <Check size={15} />}{r.name}
                </button>
              )
            })}
          </div>
        </>
      )}

      <Heading n={1} title="What they can see"
               hint="Rules that let them see photos and people add up. With none, they see nothing." />
      <VisibilityPanel filters={perms.filters} locked={user.owner}
                       onAdd={f => save(() => addFilter(user.id, f))}
                       onRemove={id => save(() => removeFilter(user.id, id))} />

      <Heading n={2} title="What they can do with it"
               hint="Pages they can open and each action — and which of the photos or people they can see it reaches." />
      <EntitlementGrid catalog={catalog} mode="user" locked={user.owner}
                       roleGrants={perms.role_grants} overrides={perms.overrides}
                       onChange={({ key, override, scope, clear }) => save(() => (clear
                         ? clearOverride(user.id, key)
                         : setOverride(user.id, key, override, scope ?? null)))} />
    </div>
  )
}

function Heading({ n, title, hint }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '4px 0 10px' }}>
      {n && (
        <span style={{
          width: 24, height: 24, borderRadius: '50%', background: C.activeText, color: '#fff',
          display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 600, flexShrink: 0,
        }}>{n}</span>
      )}
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>{title}</h2>
        <div style={{ fontSize: 13, color: C.muted }}>{hint}</div>
      </div>
    </div>
  )
}
