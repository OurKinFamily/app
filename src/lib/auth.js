/**
 * Signing in, invitations and password resets — the /api/auth/* endpoints.
 *
 * Every call resolves to { ok, status, data, error } rather than throwing:
 * the sign-in pages show the server's own sentence ("That email and password
 * don't match…", "This invitation isn't active.") and branch on the status
 * (404 = a dead link), so a thrown Error would only have to be unpicked again.
 */
const BASE = '/api/auth'

export async function authCall(path, body) {
  const init = body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
  try {
    const res = await fetch(`${BASE}${path}`, { credentials: 'same-origin', ...init })
    const data = await res.json().catch(() => null)
    const error = res.ok ? null : (typeof data?.detail === 'string' ? data.detail : 'Something went wrong. Try again.')
    return { ok: res.ok, status: res.status, data, error }
  } catch {
    return { ok: false, status: 0, data: null, error: "Couldn't reach the archive. Check your connection and try again." }
  }
}

export const login = (email, password) => authCall('/login', { email, password })
export const logout = () => authCall('/logout', {})
export const readInvite = token => authCall(`/invite/${encodeURIComponent(token)}`)
export const acceptInvite = (token, password) =>
  authCall(`/invite/${encodeURIComponent(token)}/accept`, { password })
export const forgotPassword = email => authCall('/forgot-password', { email })
export const resetPassword = (token, password) =>
  authCall(`/reset-password/${encodeURIComponent(token)}`, { password })
export const createInvite = (email, personId, roleIds = [], grants = []) =>
  authCall('/invites', { email, person_id: personId, role_ids: roleIds, grants })
