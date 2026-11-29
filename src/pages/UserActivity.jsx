import { useOutletContext } from 'react-router-dom'
import { C } from '../ui/tokens'
import { card } from '../ui/admin/users/userStyles'
import { timeAgo } from '../lib/timeAgo'

/** How much they use it, where they're signed in, and who changed their access. */
export function UserActivity() {
  const { user } = useOutletContext()
  const figures = [
    ['Sign-ins (30 days)', user.logins30],
    ['Last seen', timeAgo(user.last_seen)],
    ['Joined', timeAgo(user.joined)],
    ['Signed in on', `${user.sessions.length} ${user.sessions.length === 1 ? 'device' : 'devices'}`],
  ]
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', maxWidth: 1000 }}>
      <div style={{ flex: '1 1 380px', minWidth: 0 }}>
        <section style={panel}>
          <h2 style={heading}>Activity</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {figures.map(([label, value]) => (
              <div key={label}>
                <div style={{ fontSize: 20, fontWeight: 500 }}>{value}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{label}</div>
              </div>
            ))}
          </div>
          {/* TODO(auth): favourites count and edits count — edits need the change log
              (Core Rule 2), favourites need the account → favourites link. */}
        </section>
        <section style={panel}>
          <h2 style={heading}>Signed in on</h2>
          {user.sessions.length === 0
            ? <p style={empty}>Not signed in anywhere right now.</p>
            : user.sessions.map((s, i) => (
              <Row key={i}>{s.device} · <span style={{ color: C.muted }}>
                since {timeAgo(s.since).toLowerCase()}, last used {timeAgo(s.last_used).toLowerCase()}
              </span></Row>
            ))}
        </section>
      </div>
      <div style={{ flex: '1 1 380px', minWidth: 0 }}>
        <section style={panel}>
          <h2 style={heading}>Permission history</h2>
          {user.audit.length === 0
            ? <p style={empty}>Nothing yet.</p>
            : user.audit.map((a, i) => (
              <Row key={i}><b style={{ fontWeight: 500 }}>{a.who}</b> {a.what} ·{' '}
                <span style={{ color: C.muted }}>{timeAgo(a.when).toLowerCase()}</span></Row>
            ))}
        </section>
      </div>
    </div>
  )
}

const panel = { ...card, padding: 16, marginBottom: 16 }
const heading = { fontSize: 15, fontWeight: 500, margin: '0 0 10px' }
const empty = { margin: 0, fontSize: 14, color: C.muted }

function Row({ children }) {
  return <div style={{ fontSize: 13.5, padding: '6px 0', borderTop: `1px solid ${C.border}` }}>{children}</div>
}
