import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  getCatalog, getRoles, getRole, createRole, grantRole, revokeRole,
  getUserPermissions, addUserRole, removeUserRole, setOverride, clearOverride, addFilter, removeFilter,
} from '../../../src/lib/permissions'
import { mockFetch } from '../helpers'

describe('permissions', () => {
  beforeEach(() => { vi.resetAllMocks(); mockFetch({ ok: true }) })
  const lastCall = () => global.fetch.mock.calls.at(-1)
  const body = () => (lastCall()[1].body ? JSON.parse(lastCall()[1].body) : undefined)

  it.each([
    ['getCatalog', () => getCatalog(), 'GET', '/api/admin/catalog', undefined],
    ['getRoles', () => getRoles(), 'GET', '/api/admin/roles', undefined],
    ['getRole', () => getRole('family'), 'GET', '/api/admin/roles/family', undefined],
    ['createRole', () => createRole('Aunts', 'The aunts'), 'POST', '/api/admin/roles', { name: 'Aunts', description: 'The aunts' }],
    ['grantRole (scoped)', () => grantRole('r1', 'CAN_EDIT_DATES', 'in'), 'PUT',
      '/api/admin/roles/r1/entitlements/CAN_EDIT_DATES', { scope: 'in' }],
    ['grantRole (on/off)', () => grantRole('r1', 'CAN_SEARCH'), 'PUT',
      '/api/admin/roles/r1/entitlements/CAN_SEARCH', { scope: null }],
    ['revokeRole', () => revokeRole('r1', 'CAN_SEARCH'), 'DELETE', '/api/admin/roles/r1/entitlements/CAN_SEARCH', undefined],
    ['getUserPermissions', () => getUserPermissions('u1'), 'GET', '/api/admin/users/u1/permissions', undefined],
    ['addUserRole', () => addUserRole('u1', 'r1'), 'PUT', '/api/admin/users/u1/roles/r1', undefined],
    ['removeUserRole', () => removeUserRole('u1', 'r1'), 'DELETE', '/api/admin/users/u1/roles/r1', undefined],
    ['setOverride (grant)', () => setOverride('u1', 'CAN_EDIT_DATES', 'grant', 'in'), 'PUT',
      '/api/admin/users/u1/overrides/CAN_EDIT_DATES', { mode: 'grant', scope: 'in' }],
    ['setOverride (revoke)', () => setOverride('u1', 'CAN_SEARCH', 'revoke'), 'PUT',
      '/api/admin/users/u1/overrides/CAN_SEARCH', { mode: 'revoke', scope: null }],
    ['clearOverride', () => clearOverride('u1', 'CAN_SEARCH'), 'DELETE', '/api/admin/users/u1/overrides/CAN_SEARCH', undefined],
    ['addFilter', () => addFilter('u1', { kind: 'self' }), 'POST', '/api/admin/users/u1/filters', { kind: 'self' }],
    ['removeFilter', () => removeFilter('u1', 'f1'), 'DELETE', '/api/admin/users/u1/filters/f1', undefined],
  ])('%s calls the right place the right way', async (_n, fn, method, url, sent) => {
    expect(await fn()).toEqual({ ok: true })
    expect(lastCall()[0]).toBe(url)
    expect(lastCall()[1].method).toBe(method)
    expect(body()).toEqual(sent)
  })

  it('escapes ids that would break the path', async () => {
    await getRole('a/b')
    expect(lastCall()[0]).toBe('/api/admin/roles/a%2Fb')
  })

  describe('when the server says no', () => {
    it("throws the server's sentence", async () => {
      mockFetch({ detail: "'circles' isn't a choice for CAN_EDIT_DATES" }, { ok: false, status: 422 })
      await expect(grantRole('r1', 'CAN_EDIT_DATES', 'circles')).rejects.toThrow("'circles' isn't a choice")
    })
    it('falls back to a plain sentence when the body is not useful', async () => {
      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('x') } })
      await expect(getCatalog()).rejects.toThrow('That didn’t save. Try again.')
    })
  })
})
