import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

const state = { value: null }
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => state.value }))
const { usePersonPermissions } = await import('../../../src/lib/usePersonPermissions')

const mayWith = value => { state.value = value; return renderHook(() => usePersonPermissions()).result.current }

describe('usePersonPermissions', () => {
  it('gives one change per flag', () => {
    const may = mayWith({ isAdmin: false, me: { session: { is_owner: false }, entitlements: {
      CAN_EDIT_BIOGRAPHIES: 'all', CAN_EDIT_CONNECTIONS: 'all' } } })
    expect(may).toEqual({ add: false, facts: false, relationships: false, connections: true,
      biography: true, portrait: false, lifeStages: false,
      addLifeFacts: false, editLifeFacts: false, deleteLifeFacts: false, owner: false })
  })

  it('knows the owner, who alone makes things private', () => {
    expect(mayWith({ isAdmin: false, me: { session: { is_owner: true }, entitlements: {} } }).owner).toBe(true)
  })

  it('is all the owner’s before sessions', () => {
    const may = mayWith({ isAdmin: true, me: { email: 'o@example.com' } })
    expect(Object.values(may).every(Boolean)).toBe(true)
    expect(mayWith({ isAdmin: false, me: null }).facts).toBe(false)
  })
})
