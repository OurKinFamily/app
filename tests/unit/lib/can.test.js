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
