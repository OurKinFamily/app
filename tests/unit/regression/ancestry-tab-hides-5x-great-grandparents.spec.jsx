import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useFamilyOutline } from '../../../src/lib/useFamilyOutline'

describe('useFamilyOutline', () => {
  describe('on the ancestry tab of somebody with a deep tree', () => {
    it('asks the api for at least seven generations', async () => {
      // regression(2026-12-07): the outline asked for 6 generations, so
      // Henry/Margaret/Amelia's 5x great-grandparent (generation 7, slot
      // 128+) was never fetched and silently missing from the tree.
      global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ ancestors: [] }) }))
      const { result } = renderHook(() => useFamilyOutline({ id: 'p1' }, {}))
      await waitFor(() => expect(result.current.loading).toBe(false))
      const url = String(global.fetch.mock.calls[0][0])
      const asked = Number(new URL(url, 'http://x').searchParams.get('generations'))
      expect(asked).toBeGreaterThanOrEqual(7)
    })
  })
})
