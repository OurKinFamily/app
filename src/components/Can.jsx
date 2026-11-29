import { useMe } from '../contexts/MeContext'
import { can } from '../lib/can'
import { C } from '../ui/tokens'

/** What someone sees in place of a part of the app that isn't open to them. */
export function NotOpen({ what, are = "aren't" }) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '50vh', padding: 24 }}>
      <div style={{ maxWidth: 360, textAlign: 'center', color: C.muted }}>
        <div style={{ fontSize: 17, fontWeight: 500, color: C.text, marginBottom: 6 }}>
          {what} {are} open to you yet
        </div>
        If you think they should be, ask whoever invited you.
      </div>
    </div>
  )
}

/**
 * Shows children only if the viewer holds FLAG; otherwise FALLBACK (nothing
 * by default). Renders nothing while "who am I" is still loading, so a
 * locked thing never flashes up first.
 */
export function Can({ flag, fallback = null, children }) {
  const { me, loading } = useMe()
  if (loading) return null
  return can(me, flag) ? children : fallback
}
