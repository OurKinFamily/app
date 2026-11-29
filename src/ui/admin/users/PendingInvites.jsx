import { Mail } from 'lucide-react'
import { C } from '../../tokens'
import { timeAgo } from '../../../lib/timeAgo'
import { Section, RoleChip, Pill } from './UserBits'
import { card } from './userStyles'

/**
 * Invitations whose email has gone out, not yet accepted. They never expire —
 * each just waits until it's used or cancelled. (Invites still waiting on the
 * owner's approval live in WaitingOnYou, not here.)
 */
export function PendingInvites({ invites }) {
  if (!invites.length) return null
  return (
    <Section title="Invited, not joined yet" count={invites.length}>
      <div style={{ ...card, overflow: 'hidden' }}>
        {invites.map((inv, i) => (
          <div key={inv.id} style={{
            display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px',
            padding: '12px 16px', borderTop: i ? `1px solid ${C.border}` : 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 260px', minWidth: 0 }}>
              <span style={{
                width: 36, height: 36, borderRadius: '50%', background: C.surface,
                display: 'grid', placeItems: 'center', flexShrink: 0,
              }}>
                <Mail size={17} color={C.muted} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500 }}>{inv.name}</div>
                <div style={{ fontSize: 13, color: C.muted }}>
                  {inv.email} · sent {timeAgo(inv.sent).toLowerCase()} by {inv.by}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flex: '0 1 170px' }}>
              {inv.roles.map(r => <RoleChip key={r} role={r} />)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Pill>Resend</Pill>
              <Pill danger>Cancel</Pill>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}
