import { C } from '../../tokens'
import { card } from './userStyles'

/** Side panels on a user's page: what they've done, who changed what. */

const panel = { ...card, padding: 16, marginBottom: 16 }
const heading = { fontSize: 15, fontWeight: 500, margin: '0 0 10px' }

export function StatsPanel({ stats, recent }) {
  const figures = [
    ['Sign-ins (30 days)', stats.logins30], ['Edits', stats.edits],
    ['Favourites', stats.favourites], ['Joined', stats.joined],
  ]
  return (
    <div style={panel}>
      <h2 style={heading}>Activity</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: recent.length ? 14 : 0 }}>
        {figures.map(([label, value]) => (
          <div key={label}>
            <div style={{ fontSize: 20, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
              {typeof value === 'number' ? value.toLocaleString() : value}
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>{label}</div>
          </div>
        ))}
      </div>
      {recent.map(([what, on, when]) => (
        <div key={what + on} style={{ fontSize: 13.5, padding: '6px 0', borderTop: `1px solid ${C.border}` }}>
          {what} · <span style={{ color: C.muted }}>{on} · {when}</span>
        </div>
      ))}
    </div>
  )
}

/** Who changed this person's access, and when. */
export function AuditPanel({ audit }) {
  if (!audit.length) return null
  return (
    <div style={panel}>
      <h2 style={heading}>Permission history</h2>
      {audit.map(([who, what, when]) => (
        <div key={what + when} style={{ fontSize: 13.5, padding: '6px 0', borderTop: `1px solid ${C.border}` }}>
          <b style={{ fontWeight: 500 }}>{who}</b> {what} · <span style={{ color: C.muted }}>{when}</span>
        </div>
      ))}
    </div>
  )
}
