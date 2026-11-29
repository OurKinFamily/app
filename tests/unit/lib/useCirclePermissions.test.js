import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const state = { value: null }
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => state.value }))
const { useCirclePermissions } = await import('../../../src/lib/useCirclePermissions')

const ME = 'p-me'
const startedByMe = { started_by: ME, members: [] }
const imInIt = { started_by: null, members: [{ id: ME }] }
const neither = { started_by: null, members: [{ id: 'p-x' }] }

function mayFor(ents, circle) {
  state.value = { isAdmin: false, me: { person: { id: ME }, session: { is_owner: false }, entitlements: ents } }
  return renderHook(() => useCirclePermissions(circle)).result.current
}

describe('useCirclePermissions', () => {
  it.each([
    ['made', startedByMe, true], ['made', imInIt, false],
    ['member', imInIt, true], ['member', neither, false],
    ['all', neither, true], [null, neither, true],
  ])('with scope %s', (scope, circle, ok) => {
    expect(mayFor({ CAN_EDIT_CIRCLES: scope }, circle).edit).toBe(ok)
  })

  it('copes with a circle that lists no members', () => {
    expect(mayFor({ CAN_EDIT_CIRCLES: 'member' }, { started_by: null }).edit).toBe(false)
  })

  it('without the flags, nothing', () => {
    expect(mayFor({}, startedByMe)).toEqual({ create: false, edit: false, remove: false, members: false, anyMembers: false })
  })

  it('starting circles and adding people are plain yes or no where no circle is in view', () => {
    const may = mayFor({ CAN_CREATE_CIRCLES: null, CAN_EDIT_CIRCLE_MEMBERS: 'member' }, null)
    expect(may.create && may.anyMembers).toBe(true)
    expect(may.members).toBe(false)
  })

  it('the owner may do anything, before sessions as now', () => {
    state.value = { isAdmin: false, me: { session: { is_owner: true } } }
    expect(renderHook(() => useCirclePermissions(neither)).result.current.remove).toBe(true)
    state.value = { isAdmin: true, me: { email: 'o@example.com' } }
    expect(renderHook(() => useCirclePermissions(neither)).result.current.members).toBe(true)
    state.value = { isAdmin: false, me: null }
    expect(renderHook(() => useCirclePermissions(neither)).result.current).toMatchObject({ create: false, edit: false })
  })
})
