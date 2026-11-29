import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getUsers, getUser, sendPasswordReset, signOutEverywhere, setDisabled } from '../../../src/lib/users'
import { mockFetch } from '../helpers'

describe('users', () => {
  beforeEach(() => { vi.resetAllMocks() })
  const lastCall = () => global.fetch.mock.calls.at(-1)

  describe('getUsers', () => {
    it('GETs /api/admin/users and returns the body', async () => {
      mockFetch({ members: [], invites: [], requests: [] })
      expect(await getUsers()).toEqual({ members: [], invites: [], requests: [] })
      expect(lastCall()[0]).toBe('/api/admin/users')
    })
    it('says plainly when the viewer is not the owner', async () => {
      mockFetch({}, { ok: false, status: 403 })
      await expect(getUsers()).rejects.toThrow('Only the owner can see users.')
    })
    it('throws a generic error otherwise', async () => {
      mockFetch({}, { ok: false, status: 500 })
      await expect(getUsers()).rejects.toThrow('Failed to load users')
    })
  })

  describe('getUser', () => {
    it('GETs one user by id', async () => {
      mockFetch({ id: 'u1' })
      expect(await getUser('u/1')).toEqual({ id: 'u1' })
      expect(lastCall()[0]).toBe('/api/admin/users/u%2F1')
    })
    it('says so when there is no such user', async () => {
      mockFetch({}, { ok: false, status: 404 })
      await expect(getUser('x')).rejects.toThrow('No such user.')
    })
    it('throws a generic error otherwise', async () => {
      mockFetch({}, { ok: false, status: 500 })
      await expect(getUser('x')).rejects.toThrow('Failed to load this user')
    })
  })

  describe('the account actions', () => {
    it.each([
      ['sendPasswordReset', () => sendPasswordReset('u1'), '/api/admin/users/u1/password-reset'],
      ['signOutEverywhere', () => signOutEverywhere('u1'), '/api/admin/users/u1/sign-out-everywhere'],
      ['setDisabled(true)', () => setDisabled('u1', true), '/api/admin/users/u1/disable'],
      ['setDisabled(false)', () => setDisabled('u1', false), '/api/admin/users/u1/enable'],
    ])('%s POSTs to the right place and returns the body', async (_n, call, url) => {
      mockFetch({ ok: true })
      expect(await call()).toEqual({ ok: true })
      expect(lastCall()[0]).toBe(url)
      expect(lastCall()[1].method).toBe('POST')
    })
    it("passes the server's sentence through on failure", async () => {
      mockFetch({ detail: "The owner account can't be disabled." }, { ok: false, status: 409 })
      await expect(setDisabled('u1', true)).rejects.toThrow("The owner account can't be disabled.")
    })
    it('falls back to a plain sentence when the body is not useful', async () => {
      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('x') } })
      await expect(signOutEverywhere('u1')).rejects.toThrow('That didn’t work. Try again.')
    })
  })
})
