import { Link } from 'react-router-dom'
import { C } from '../../tokens'

/** Small shared pieces of the Users admin page. */

export function Section({ title, count, children, aside }) {
  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '0 0 10px' }}>
        <h2 style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>{title}</h2>
        {count != null && <span style={{ fontSize: 13, color: C.muted }}>{count}</span>}
        <span style={{ flex: 1 }} />
        {aside}
      </div>
      {children}
    </section>
  )
}

const ROLE_TONE = {
  Family: ['#e6f4ea', '#137333'],
  Curator: ['#e8f0fe', '#0b57d0'],
  Cousin: ['#fef7e0', '#8a5a00'],
}

/**
 * A role's name, linking to the role's page. `link={false}` where the chip
 * already sits inside a link (a link can't hold another) or on the role's own
 * page. The click stops here so a clickable row behind it (the members list)
 * doesn't open the person instead.
 */
export function RoleChip({ role, link = true }) {
  const [bg, fg] = ROLE_TONE[role] || [C.surface, C.muted]
  const chip = (
    <span style={{
      display: 'inline-block', padding: '2px 9px', borderRadius: 10,
      fontSize: 12, fontWeight: 500, background: bg, color: fg, whiteSpace: 'nowrap',
    }}>
      {role}
    </span>
  )
  return link
    ? (
      <Link to={`/admin/roles/${role.toLowerCase()}`} title={`Open the ${role} role`}
            onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}
            style={{ textDecoration: 'none' }}>
        {chip}
      </Link>
    )
    : chip
}

export function OwnerBadge() {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 9px', borderRadius: 10,
      fontSize: 12, fontWeight: 500, background: '#1f1f1f', color: '#fff',
    }}>
      Owner
    </span>
  )
}

export function Pill({ children, onClick, primary, danger, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={{
      height: 32, padding: '0 14px', borderRadius: 16, cursor: 'pointer',
      font: 'inherit', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap',
      border: primary ? 0 : `1px solid ${C.border}`,
      background: primary ? C.activeText : C.bg,
      color: primary ? '#fff' : danger ? '#a50e0e' : C.text,
    }}>
      {children}
    </button>
  )
}
