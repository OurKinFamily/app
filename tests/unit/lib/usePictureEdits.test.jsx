import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const state = { value: null }
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => state.value }))
const { usePictureEdits } = await import('../../../src/lib/usePictureEdits')

function setupEdits(value) {
  state.value = value
  return renderHook(() => usePictureEdits()).result.current
}

describe('usePictureEdits', () => {
  it('gives a signed-in person exactly the tools their flags allow', () => {
    const may = setupEdits({ isAdmin: false, me: { can_edit_media: true, entitlements: { CAN_CROP: 'all', CAN_ROTATE: 'all' } } })
    expect(may).toEqual({ rotate: true, crop: true, tone: false, repair: false, original: false, remove: false })
  })

  it('gives nobody any tool where the photos are read-only', () => {
    const may = setupEdits({ isAdmin: true, me: { can_edit_media: false, entitlements: { CAN_CROP: 'all' } } })
    expect(Object.values(may).every(v => v === false)).toBe(true)
  })

  it('keeps them the owner’s before sessions', () => {
    expect(setupEdits({ isAdmin: true, me: { can_edit_media: true } }).crop).toBe(true)
    expect(setupEdits({ isAdmin: false, me: { can_edit_media: true } }).crop).toBe(false)
  })

  it('copes with not knowing who is looking yet', () => {
    expect(setupEdits({ isAdmin: false, me: null }).rotate).toBe(false)
  })
})
