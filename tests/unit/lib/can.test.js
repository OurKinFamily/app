import { describe, it, expect } from 'vitest'
import { can } from '../../../src/lib/can'

describe('can', () => {
  it('lets a signed-in person do only what their entitlements hold', () => {
    const me = { entitlements: { CAN_VIEW_PHOTOS: 'all' } }
    expect(can(me, 'CAN_VIEW_PHOTOS')).toBe(true)
    expect(can(me, 'CAN_PLAY_VIDEOS')).toBe(false)
  })

  it('leaves the old world open when nobody is signed in with a session', () => {
    expect(can({ can_see_gallery: true }, 'CAN_VIEW_PHOTOS')).toBe(true)
    expect(can(null, 'CAN_VIEW_PHOTOS')).toBe(true)
  })
})

describe('can, for something that was owner-only before sessions', () => {
  it('uses the legacy answer when nobody is signed in with a session', () => {
    expect(can(null, 'CAN_EDIT_DATES', false)).toBe(false)
    expect(can({ is_admin: true }, 'CAN_EDIT_DATES', true)).toBe(true)
  })

  it('ignores the legacy answer once there is a session', () => {
    expect(can({ entitlements: { CAN_EDIT_DATES: 'all' } }, 'CAN_EDIT_DATES', false)).toBe(true)
    expect(can({ entitlements: {} }, 'CAN_EDIT_DATES', true)).toBe(false)
  })
})
