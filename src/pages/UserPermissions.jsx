import { Link, useOutletContext } from 'react-router-dom'
import { C } from '../ui/tokens'
import { card } from '../ui/admin/users/userStyles'

/**
 * NOT WIRED YET — says so, rather than showing sample permissions that look real.
 *
 * TODO(auth): bring back the two-layer editor once the api can read and save it:
 *   - GET  /admin/users/{id}/permissions → roles, overrides, visibility grants
 *   - PUT  … to save, with an audit_log row per change (Core Rule 2)
 * The design is built and waiting:
 *   <VisibilityPanel key={user.id} filters={…} />            (ui/admin/users/VisibilityPanel)
 *   <EntitlementGrid key={user.id} roles={…} overrides={…} /> (ui/admin/users/EntitlementGrid)
 * — see git history of this file for the full layout (Layer 1 / Layer 2 headings).
 */
export function UserPermissions() {
  const { user } = useOutletContext()
  return (
    <div style={{ ...card, padding: 20, maxWidth: 720 }}>
      <h2 style={{ fontSize: 15, fontWeight: 500, margin: '0 0 8px' }}>Not hooked up yet</h2>
      <p style={{ margin: '0 0 10px', fontSize: 14, color: C.muted }}>
        {user.owner
          ? 'This is the owner account — it can do and see everything, always.'
          : 'Permissions aren’t enforced yet, so this account can look around but can’t change anything.'}
      </p>
      {!user.owner && (
        <p style={{ margin: 0, fontSize: 14, color: C.muted }}>
          This is where you'll choose what {user.name.split(' ')[0]} can see and do.{' '}
          <Link to="/admin/roles" style={{ color: C.activeText, textDecoration: 'none' }}>Roles</Link>{' '}
          are set up the same way.
        </p>
      )}
    </div>
  )
}
