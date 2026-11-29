import { Navigate, Outlet } from 'react-router-dom'
import { useMe, homePath } from '../contexts/MeContext'

/**
 * Route guard — wrap admin-only routes as a layout route:
 *   <Route element={<AdminOnly />}>
 *     <Route path="/admin/..." element={<AdminPage />} />
 *   </Route>
 *
 * Also usable as a UI guard:
 *   <AdminOnly>{children}</AdminOnly>  — renders nothing when not admin
 */
export function AdminOnly({ children }) {
  const { isAdmin, loading, me } = useMe()
  if (loading) return null
  // Signed in with a session: as a route guard, page entitlements decide (at
  // the Layout's gate). As a UI guard inside a page, the admin-only bits show
  // to the owner alone until each gets its own entitlement.
  if (me?.entitlements) {
    if (children === undefined) return <Outlet />
    return me.session?.is_owner ? children : null
  }
  if (!isAdmin) return children !== undefined ? null : <Navigate to={homePath(me)} replace />
  return children ?? <Outlet />
}
