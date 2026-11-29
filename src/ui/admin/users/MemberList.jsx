import { ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../../Avatar'
import { C } from '../../tokens'
import { Section, RoleChip, OwnerBadge } from './UserBits'
import { card } from './userStyles'

/**
 * Everyone who can sign in, one row each.
 *
 * Rows rather than a <table> so a phone gets a stacked version for free: the
 * columns wrap under the name instead of scrolling sideways. A row opens that
 * person's page — that's where entitlements and filters live,
 * so this list stays a glance: who, what role, still around?
 */
export function MemberList({ users }) {
  const navigate = useNavigate()
  return (
    <Section title="Members" count={users.length}>
      <div style={{ ...card, overflow: 'hidden' }}>
        {users.map((u, i) => (
          <div key={u.id} role="button" tabIndex={0}
               onClick={() => navigate(`/admin/users/${u.id}`)}
               onKeyDown={e => { if (e.key === 'Enter') navigate(`/admin/users/${u.id}`) }}
               style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '12px 16px', cursor: 'pointer',
            borderTop: i ? `1px solid ${C.border}` : 0,
            opacity: u.status === 'disabled' ? 0.55 : 1,
          }}>
            {/* Content wraps inside its own box; the chevron stays pinned right. */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap',
                          alignItems: 'center', gap: '6px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 260px', minWidth: 0 }}>
              <Avatar name={u.name} size={36} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500, display: 'flex', gap: 8, alignItems: 'center' }}>
                  {u.name}
                  {u.note && <span style={{ fontSize: 12, color: C.muted, fontWeight: 400 }}>{u.note}</span>}
                </div>
                <div style={{ fontSize: 13, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {u.email}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flex: '0 1 170px', flexWrap: 'wrap' }}>
              {u.owner ? <OwnerBadge /> : u.roles.map(r => <RoleChip key={r} role={r} />)}
            </div>

            <div style={{ flex: '0 0 110px', fontSize: 13, color: C.muted }}>
              {u.status === 'disabled'
                ? <span style={{ color: '#a50e0e' }}>Disabled</span>
                : <>Seen {u.lastSeen.toLowerCase()}</>}
            </div>

            <div style={{ flex: '0 0 80px', fontSize: 13, color: C.muted, textAlign: 'right' }}>
              {u.edits.toLocaleString()} edits
            </div>
            </div>

            <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} />
          </div>
        ))}
      </div>
    </Section>
  )
}
