import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { C } from '../ui/tokens'
import { LoadingDots } from '../ui/LoadingDots'
import { card } from '../ui/admin/users/userStyles'
import { VisibilityPanel } from '../ui/admin/users/VisibilityPanel'
import { addFilter, getUserPermissions, removeFilter } from '../lib/permissions'
import { useToast } from '../components/Toast'

/**
 * Their scope: which photos and people exist for them at all.
 *
 * Grants add up (themselves, their family, chosen people, their circles,
 * everything); restrictions ("never these people", dates) cut down after and
 * always win. With no grants they see nothing. What they may then DO with
 * what they can see is the Permissions tab.
 *
 * Every change saves straight away and lands in their permission history.
 */
export function UserScope() {
  const { user } = useOutletContext()
  const { toast } = useToast()
  const [perms, setPerms] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    getUserPermissions(user.id).then(setPerms).catch(e => setError(e.message))
  }, [user.id])
  useEffect(() => { load() }, [load])

  async function save(fn) {
    try { await fn(); load() } catch (e) { toast.error(e.message) }
  }

  if (error) return <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>
  if (!perms) return <LoadingDots />

  return (
    <div style={{ maxWidth: 820 }}>
      {!user.owner && (
        <p style={{ margin: '0 0 18px', padding: '10px 14px', borderRadius: 12, background: '#fef7e0',
                    color: '#5f4300', fontSize: 14 }}>
          Enforced so far: the photos they're in, and “Everything”. Family, chosen people, circles,
          “never” and dates are saved but not enforced yet.
        </p>
      )}
      <h2 style={{ fontSize: 15, fontWeight: 500, margin: '4px 0 2px' }}>What they can see</h2>
      <p style={{ fontSize: 13, color: C.muted, margin: '0 0 12px' }}>
        Everyone starts with the photos they're in. Rules below add more; “never” and dates cut back.
      </p>
      {/* The default, always on — shown so the tab never looks like "nothing". */}
      <div style={{ ...card, padding: '12px 16px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '1px 8px', borderRadius: 9,
                       background: C.surface, border: `1px solid ${C.border}`, color: C.muted }}>ALWAYS</span>
        <span style={{ fontSize: 14 }}>
          {user.owner ? 'Everything — the owner sees the whole archive.' : 'Photos they’re in'}
        </span>
      </div>
      <VisibilityPanel filters={perms.filters} locked={user.owner}
                       onAdd={f => save(() => addFilter(user.id, f))}
                       onRemove={id => save(() => removeFilter(user.id, id))} />
    </div>
  )
}
