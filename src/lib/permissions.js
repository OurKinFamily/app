/**
 * Roles, the entitlement catalogue, and each user's permissions — /api/admin/*.
 *
 * Every change saves immediately on the server and is audited there; these
 * are thin calls that throw the server's own sentence when it says no.
 */
const BASE = '/api/admin'
const enc = encodeURIComponent

async function call(method, path, body) {
  const init = { method }
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(body)
  }
  const res = await fetch(`${BASE}${path}`, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t save. Try again.')
  return data
}

export const getCatalog = () => call('GET', '/catalog')
export const getRoles = () => call('GET', '/roles')
export const getRole = ident => call('GET', `/roles/${enc(ident)}`)
export const createRole = (name, description) => call('POST', '/roles', { name, description })
export const grantRole = (ident, key, scope = null) =>
  call('PUT', `/roles/${enc(ident)}/entitlements/${enc(key)}`, { scope })
export const revokeRole = (ident, key) => call('DELETE', `/roles/${enc(ident)}/entitlements/${enc(key)}`)

export const getUserPermissions = id => call('GET', `/users/${enc(id)}/permissions`)
export const addUserRole = (id, roleId) => call('PUT', `/users/${enc(id)}/roles/${enc(roleId)}`)
export const removeUserRole = (id, roleId) => call('DELETE', `/users/${enc(id)}/roles/${enc(roleId)}`)
export const setOverride = (id, key, mode, scope = null) =>
  call('PUT', `/users/${enc(id)}/overrides/${enc(key)}`, { mode, scope })
export const clearOverride = (id, key) => call('DELETE', `/users/${enc(id)}/overrides/${enc(key)}`)
export const addFilter = (id, filter) => call('POST', `/users/${enc(id)}/filters`, filter)
export const removeFilter = (id, filterId) => call('DELETE', `/users/${enc(id)}/filters/${enc(filterId)}`)
