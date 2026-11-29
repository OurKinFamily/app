import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  authCall, login, logout, readInvite, acceptInvite, forgotPassword, resetPassword, createInvite,
} from '../../../src/lib/auth'
import { mockFetch } from '../helpers'

describe('auth', () => {
  beforeEach(() => { vi.resetAllMocks() })
  const lastCall = () => global.fetch.mock.calls.at(-1)
  const lastBody = () => JSON.parse(lastCall()[1].body)

  describe('authCall', () => {
    describe('when the server says yes', () => {
      it('returns ok with the body and no error', async () => {
        mockFetch({ ok: true })
        expect(await authCall('/me')).toEqual({ ok: true, status: 200, data: { ok: true }, error: null })
      })
      it('GETs when there is no body', async () => {
        mockFetch({})
        await authCall('/me')
        expect(lastCall()[1].method).toBeUndefined()
      })
    })

    describe('when the server says no', () => {
      it("passes the server's own sentence through", async () => {
        mockFetch({ detail: 'This invitation isn\'t active.' }, { ok: false, status: 404 })
        const out = await authCall('/invite/x')
        expect(out).toMatchObject({ ok: false, status: 404, error: "This invitation isn't active." })
      })
      it('falls back to a plain sentence when detail is not text', async () => {
        mockFetch({ detail: [{ msg: 'field required' }] }, { ok: false, status: 422 })
        expect((await authCall('/login', {})).error).toBe('Something went wrong. Try again.')
      })
      it('copes with a body that is not JSON', async () => {
        global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error('html') } })
        expect(await authCall('/login', {})).toMatchObject({ ok: false, status: 502, data: null })
      })
    })

    describe('when the network fails', () => {
      it('says the archive could not be reached', async () => {
        global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
        expect(await authCall('/login', {})).toMatchObject({ ok: false, status: 0 })
      })
    })
  })

  describe('the named calls', () => {
    beforeEach(() => mockFetch({}))

    it.each([
      ['login', () => login('a@example.com', 'pw'), '/api/auth/login', { email: 'a@example.com', password: 'pw' }],
      ['logout', () => logout(), '/api/auth/logout', {}],
      ['acceptInvite', () => acceptInvite('t/1', 'pw'), '/api/auth/invite/t%2F1/accept', { password: 'pw' }],
      ['forgotPassword', () => forgotPassword('a@example.com'), '/api/auth/forgot-password', { email: 'a@example.com' }],
      ['resetPassword', () => resetPassword('t', 'pw'), '/api/auth/reset-password/t', { password: 'pw' }],
      ['createInvite', () => createInvite('a@example.com', 'p1'), '/api/auth/invites',
        { email: 'a@example.com', person_id: 'p1', role_ids: [], grants: [] }],
      ['createInvite with roles and scope', () => createInvite('a@example.com', 'p1', ['r1'], ['immediate_family']),
        '/api/auth/invites', { email: 'a@example.com', person_id: 'p1', role_ids: ['r1'], grants: ['immediate_family'] }],
    ])('%s POSTs the right body to the right place', async (_name, call, url, body) => {
      await call()
      expect(lastCall()[0]).toBe(url)
      expect(lastCall()[1].method).toBe('POST')
      expect(lastBody()).toEqual(body)
    })

    it('readInvite GETs the invite by token', async () => {
      await readInvite('abc')
      expect(lastCall()[0]).toBe('/api/auth/invite/abc')
      expect(lastCall()[1].method).toBeUndefined()
    })
  })
})
