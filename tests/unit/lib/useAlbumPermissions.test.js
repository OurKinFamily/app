import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const state = { value: null }
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => state.value }))
const { useAlbumPermissions } = await import('../../../src/lib/useAlbumPermissions')

const ME = 'p-me'
const mine = { created_by_id: ME, is_private: true }
const sharedTheirs = { created_by_id: 'p-owner', is_private: false }
const privateTheirs = { created_by_id: 'p-owner', is_private: true }

function mayFor(ents, album, extra = {}) {
  state.value = { isAdmin: false, me: { person: { id: ME }, session: { is_owner: false }, entitlements: ents }, ...extra }
  return renderHook(() => useAlbumPermissions(album)).result.current
}

describe('useAlbumPermissions', () => {
  it('with "albums they made", only their own', () => {
    const ents = { CAN_EDIT_ALBUMS: 'made', CAN_DELETE_ALBUMS: 'made', CAN_ADD_TO_ALBUMS: 'made' }
    expect(mayFor(ents, mine)).toMatchObject({ edit: true, remove: true, addPhotos: true, share: true })
    expect(mayFor(ents, sharedTheirs)).toMatchObject({ edit: false, remove: false, addPhotos: false, share: false })
  })

  it('with "all albums they can see", shared ones too — but never someone else’s private one', () => {
    const ents = { CAN_EDIT_ALBUMS: 'all' }
    expect(mayFor(ents, sharedTheirs).edit).toBe(true)
    expect(mayFor(ents, privateTheirs).edit).toBe(false)
    expect(mayFor({ CAN_EDIT_ALBUMS: null }, sharedTheirs).edit).toBe(true)   // no scope means all
  })

  it('without the flag, nothing', () => {
    expect(mayFor({}, mine)).toMatchObject({ create: false, edit: false, remove: false, addPhotos: false })
  })

  it('making albums is a plain yes or no', () => {
    expect(mayFor({ CAN_CREATE_ALBUMS: null }, null).create).toBe(true)
  })

  it('lists only albums they may add to', () => {
    expect([mine, sharedTheirs].filter(mayFor({ CAN_ADD_TO_ALBUMS: 'made' }, null).canAddTo)).toEqual([mine])
    expect([mine, sharedTheirs].filter(mayFor({ CAN_ADD_TO_ALBUMS: 'all' }, null).canAddTo)).toHaveLength(2)
    expect([mine].filter(mayFor({}, null).canAddTo)).toEqual([])
  })

  it('the owner may do anything, before sessions as now', () => {
    state.value = { isAdmin: false, me: { person: { id: ME }, session: { is_owner: true }, entitlements: {} } }
    const may = renderHook(() => useAlbumPermissions(privateTheirs)).result.current
    expect(may.edit && may.remove && may.share && may.canAddTo(privateTheirs)).toBe(true)
    state.value = { isAdmin: true, me: { email: 'o@example.com' } }
    expect(renderHook(() => useAlbumPermissions(privateTheirs)).result.current.edit).toBe(true)
    state.value = { isAdmin: false, me: null }
    expect(renderHook(() => useAlbumPermissions(null)).result.current.create).toBe(false)
  })
})
