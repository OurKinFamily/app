import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const state = { value: null }
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => state.value }))
const { useFacePermissions } = await import('../../../src/lib/useFacePermissions')

function setupMay(ents, extra = {}) {
  state.value = { isAdmin: false, me: { session: { id: 'u-me' }, entitlements: ents, ...extra } }
  return renderHook(() => useFacePermissions()).result.current
}
const flags = (...keys) => Object.fromEntries(keys.map(k => [k, 'all']))

describe('useFacePermissions', () => {
  it('gives one button per flag', () => {
    const may = setupMay(flags('CAN_REJECT_FACE_GUESSES', 'CAN_SEE_FACE_GUESSES', 'CAN_DISMISS_FACES'))
    expect(may).toMatchObject({ tag: false, confirm: false, reject: true, seeGuesses: true, dismiss: true, addPeople: false })
  })

  it('lets someone confirm guesses without tagging freely', () => {
    expect(setupMay(flags('CAN_CONFIRM_FACE_GUESSES'))).toMatchObject({ tag: false, confirm: true })
  })

  it('counts tagging as being able to confirm too', () => {
    expect(setupMay(flags('CAN_TAG_FACES')).confirm).toBe(true)
  })

  describe('removing a tag', () => {
    const mine = { tagged_by_all: ['u-me', 'u-me'] }
    const someoneElses = { tagged_by_all: ['u-me', 'u-cayce'] }
    const old = { tagged_by_all: [null] }

    it('reaches anyone’s with "anyone’s"', () => {
      const may = setupMay(flags('CAN_UNTAG_ANY_FACE'))
      expect([mine, someoneElses, old].every(p => may.untag(p))).toBe(true)
    })

    it('reaches only tags they made with "their own"', () => {
      const may = setupMay(flags('CAN_UNTAG_OWN_FACES'))
      expect(may.untag(mine)).toBe(true)
      expect(may.untag(someoneElses)).toBe(false)
      expect(may.untag(old)).toBe(false)               // from before tags remembered who made them
      expect(may.untag({})).toBe(false)
    })

    it('reaches none without either', () => {
      expect(setupMay({}).untag(mine)).toBe(false)
    })

    it('needs to know who is asking', () => {
      state.value = { isAdmin: false, me: { entitlements: flags('CAN_UNTAG_OWN_FACES') } }
      expect(renderHook(() => useFacePermissions()).result.current.untag(mine)).toBe(false)
    })
  })

  it('is the owner’s before sessions', () => {
    state.value = { isAdmin: true, me: { email: 'owner@example.com' } }
    const may = renderHook(() => useFacePermissions()).result.current
    expect(may.tag && may.dismiss && may.untag({ tagged_by_all: [null] })).toBe(true)
  })
})
