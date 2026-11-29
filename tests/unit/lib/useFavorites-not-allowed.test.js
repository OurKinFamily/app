import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'

vi.mock('../../../src/contexts/MeContext', () => ({ useCan: () => false }))

describe('useFavorites without CAN_FAVORITE', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }))
  })

  it('hands out no toggle, so no heart is drawn anywhere', async () => {
    const { useFavorites } = await import('../../../src/lib/useFavorites')
    const { result } = renderHook(() => useFavorites())
    expect(result.current.toggle).toBeNull()
    expect(result.current.favs).toBeInstanceOf(Set)
  })
})
