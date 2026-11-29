import { useCallback, useEffect, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { InviteDialog } from '../ui/admin/users/InviteDialog'
import { C } from '../ui/tokens'
import { LoadingDots } from '../ui/LoadingDots'
import { WaitingOnYou } from '../ui/admin/users/WaitingOnYou'
import { MemberList } from '../ui/admin/users/MemberList'
import { PendingInvites } from '../ui/admin/users/PendingInvites'
import { getUsers } from '../lib/users'

/**
 * Who can sign in, who's been invited, and who's asking — from the users
 * database. Ordered by what needs attention: everyone waiting on a decision,
 * then the members, then the invitations already sent.
 *
 * Owner only for now (the api says 403 to anyone else). Approve / decline /
 * resend / cancel buttons are still for show; each user's page comes next.
 */
export function UsersPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [inviting, setInviting] = useState(false)

  const load = useCallback(() => {
    getUsers().then(setData).catch(e => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  return (
    <div style={{ maxWidth: 1040 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 20px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>Users</h1>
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

      {inviting && <InviteDialog onClose={() => { setInviting(false); load() }} />}
      {error && <p style={{ color: '#a50e0e', fontSize: 14 }}>{error}</p>}
      {!data && !error && <LoadingDots />}
      {data && (
        <>
          <WaitingOnYou requests={data.requests} invites={data.invites.filter(i => i.awaiting_approval)} />
          <MemberList users={data.members} />
          <PendingInvites invites={data.invites.filter(i => !i.awaiting_approval)} />
        </>
      )}
    </div>
  )
}
