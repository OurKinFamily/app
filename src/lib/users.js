const BASE = '/api'
/** The Users admin page: members, sent invites, join requests. Owner only for now. */
export async function getUsers() {
  const res = await fetch(`${BASE}/admin/users`)
  if (!res.ok) throw new Error(res.status === 403 ? 'Only the owner can see users.' : 'Failed to load users')
  return res.json()
}

/** One user's page: account, devices, permission history. */
export async function getUser(id) {
  const res = await fetch(`${BASE}/admin/users/${encodeURIComponent(id)}`)
  if (!res.ok) throw new Error(res.status === 404 ? 'No such user.' : 'Failed to load this user')
  return res.json()
}

async function act(id, what) {
  const res = await fetch(`${BASE}/admin/users/${encodeURIComponent(id)}/${what}`, { method: 'POST' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.')
  return data
}

/** A one-hour reset link, returned to copy (email isn't wired yet). */
export const sendPasswordReset = id => act(id, 'password-reset')
export const signOutEverywhere = id => act(id, 'sign-out-everywhere')
export const setDisabled = (id, disabled) => act(id, disabled ? 'disable' : 'enable')
