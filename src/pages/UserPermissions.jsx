import { useOutletContext } from 'react-router-dom'
import { C } from '../ui/tokens'
import { EntitlementGrid } from '../ui/admin/users/EntitlementGrid'
import { VisibilityPanel } from '../ui/admin/users/VisibilityPanel'

/**
 * The two layers, in the order they apply: what exists for them, then what
 * they can do to it.
 */
export function UserPermissions() {
  const { user, d, locked } = useOutletContext()
  return (
    <div style={{ maxWidth: 820 }}>
      <Layer n={1} title="What they can see"
             hint="Which photos and people exist for them at all. Everything below happens inside this." />
      <VisibilityPanel key={user.id} filters={d.filters} locked={locked} />
      <Layer n={2} title="What they can do with it"
             hint="Pages they can open, each action, and which of the photos or people they can see it reaches." />
      <EntitlementGrid key={user.id} roles={user.roles} overrides={d.overrides} locked={locked} />
    </div>
  )
}

function Layer({ n, title, hint }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '4px 0 10px' }}>
      <span style={{
        width: 24, height: 24, borderRadius: '50%', background: C.activeText, color: '#fff',
        display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 600, flexShrink: 0,
      }}>{n}</span>
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>{title}</h2>
        <div style={{ fontSize: 13, color: C.muted }}>{hint}</div>
      </div>
    </div>
  )
}
