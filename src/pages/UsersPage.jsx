import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { InviteDialog } from '../ui/admin/users/InviteDialog'
import { C } from '../ui/tokens'
import { WaitingOnYou } from '../ui/admin/users/WaitingOnYou'
import { MemberList } from '../ui/admin/users/MemberList'
import { PendingInvites } from '../ui/admin/users/PendingInvites'
import { SAMPLE_REQUESTS, SAMPLE_USERS, SAMPLE_INVITES } from '../ui/admin/users/usersFixtures'

/**
 * Who can sign in, who's been invited, and who's asking.
 *
 * Lists are still sample data. "Invite someone" is real (owner only). Ordered by what needs
 * attention — everyone waiting on a decision, then the members, then the
 * invitations already sent. Roles and each person's entitlements come later, on
 * their own pages.
 */
export function UsersPage() {
  const [inviting, setInviting] = useState(false)
  return (
    <div style={{ maxWidth: 1040 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 20px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>Users</h1>
        <span style={{ fontSize: 13, color: C.muted }}>sample data</span>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => setInviting(true)} style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          height: 40, padding: '0 18px', borderRadius: 20, border: 0, cursor: 'pointer',
          font: 'inherit', fontSize: 14, fontWeight: 500,
          background: C.activeText, color: '#fff',
        }}>
          <UserPlus size={18} />
          Invite someone
        </button>
      </div>

      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      <WaitingOnYou
        requests={SAMPLE_REQUESTS}
        invites={SAMPLE_INVITES.filter(i => i.awaitingApproval)}
      />
      <MemberList users={SAMPLE_USERS} />
      <PendingInvites invites={SAMPLE_INVITES.filter(i => !i.awaitingApproval)} />
    </div>
  )
}
