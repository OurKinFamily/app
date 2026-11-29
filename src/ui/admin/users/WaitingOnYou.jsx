import { Avatar } from '../../Avatar'
import { C } from '../../tokens'
import { timeAgo } from '../../../lib/timeAgo'
import { Section, Pill, RoleChip } from './UserBits'
import { card } from './userStyles'

/**
 * Everyone who wants in and is waiting on the owner's decision. Top of the
 * page, because it's the only part that is waiting on somebody.
 *
 * Two kinds, one question ("let them in?"):
 *   - asked to join themselves, from the sign-in page. Not asked how they're
 *     related — working that out is the owner's job — only for an optional
 *     message, where most will say who they are anyway. Approving becomes an
 *     invite: link them to a person in the tree, pick a role, send.
 *   - invited by somebody else (a curator, or anyone with CAN_INVITE). Their
 *     email hasn't gone out; it goes when the owner approves.
 */
export function WaitingOnYou({ requests, invites }) {
  const total = requests.length + invites.length
  if (!total) return null
  return (
    <Section title="Waiting on you" count={total}>
      <div style={{ display: 'grid', gap: 10,
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' }}>
        {requests.map(r => (
          <Card key={r.id} name={r.name} email={r.email} kind="Asked to join" when={timeAgo(r.asked)}
                actions={<><Pill primary>Approve &amp; invite…</Pill><Pill>Decline</Pill></>}>
            {r.message
              ? <p style={{ margin: 0, fontSize: 14, fontStyle: 'italic' }}>“{r.message}”</p>
              : <p style={{ margin: 0, fontSize: 14, color: C.muted }}>No message.</p>}
          </Card>
        ))}
        {invites.map(inv => (
          <Card key={inv.id} name={inv.name} email={inv.email} kind={`Invited by ${inv.by}`} when={timeAgo(inv.sent)}
                actions={<><Pill primary>Approve &amp; send</Pill><Pill danger>Reject</Pill></>}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, flexWrap: 'wrap' }}>
              <span style={{ color: C.muted }}>{inv.by} picked:</span>
              {inv.roles.map(role => <RoleChip key={role} role={role} />)}
            </div>
          </Card>
        ))}
      </div>
    </Section>
  )
}

function Card({ name, email, kind, when, actions, children }) {
  return (
    <div style={{ ...card, padding: 16, borderColor: '#d2e3fc', background: '#f8fbff',
                  display: 'flex', flexDirection: 'column' }}>
      <div style={{ fontSize: 11.5, fontWeight: 500, letterSpacing: '.05em', textTransform: 'uppercase',
                    color: C.activeText, marginBottom: 10 }}>
        {kind} · <span style={{ color: C.muted }}>{when}</span>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Avatar name={name} size={40} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 500 }}>{name}</div>
          <div style={{ fontSize: 13, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis' }}>{email}</div>
        </div>
      </div>
      <div style={{ margin: '12px 0 14px', flex: 1 }}>{children}</div>
      <div style={{ display: 'flex', gap: 8 }}>{actions}</div>
    </div>
  )
}
