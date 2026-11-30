import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useMediaDetail } from '../../../src/lib/useMediaDetail'
import { enqueue, editsFor, _reset } from '../../../src/lib/pendingEdits'

const flush = () => new Promise(r => setTimeout(r, 0))
const answer = body => Promise.resolve({ ok: true, json: () => Promise.resolve(body) })

function setup(props = { path: 'a.jpg', version: 1, revision: 0 }) {
  return renderHook(p => useMediaDetail(p.path, p.version, p.revision), { initialProps: props })
}

beforeEach(() => { _reset(); global.fetch = vi.fn(() => answer({ n: 1 })) })

describe('useMediaDetail', () => {
  it('fetches the detail for the photograph', async () => {
    const { result } = setup()
    await waitFor(() => expect(result.current).toEqual({ n: 1 }))
    expect(global.fetch).toHaveBeenCalledWith('/api/gallery/detail?path=a.jpg')
  })

  it('fetches nothing without a photograph', () => {
    const { result } = setup({ path: null })
    expect(result.current).toBeNull()
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('clears at once when the photograph changes', async () => {
    const { result, rerender } = setup()
    await waitFor(() => expect(result.current).toEqual({ n: 1 }))
    global.fetch = vi.fn(() => new Promise(() => {}))
    rerender({ path: 'b.jpg', version: 1, revision: 0 })
    expect(result.current).toBeNull()
  })

  it('keeps showing the old detail while a revision refetches', async () => {
    // regression(2026-11-30): a revision bump blanked the panel for the
    // length of the request after every edit (app#143).
    const { result, rerender } = setup()
    await waitFor(() => expect(result.current).toEqual({ n: 1 }))
    global.fetch = vi.fn(() => new Promise(() => {}))
    rerender({ path: 'a.jpg', version: 1, revision: 1 })
    expect(result.current).toEqual({ n: 1 })
  })

  it('keeps what it has when a refetch fails', async () => {
    const { result, rerender } = setup()
    await waitFor(() => expect(result.current).toEqual({ n: 1 }))
    global.fetch = vi.fn(() => Promise.resolve({ ok: false }))
    await act(async () => { rerender({ path: 'a.jpg', version: 1, revision: 1 }); await flush() })
    expect(result.current).toEqual({ n: 1 })
  })

  it('shrugs off an unreachable server', async () => {
    global.fetch = vi.fn(() => Promise.reject(new TypeError('down')))
    const { result } = setup()
    await act(flush)
    expect(result.current).toBeNull()
  })

  it('ignores an answer for a photograph it has left', async () => {
    let late
    global.fetch = vi.fn(() => new Promise(r => { late = r }))
    const { result, rerender } = setup()
    global.fetch = vi.fn(() => new Promise(() => {}))
    rerender({ path: 'b.jpg', version: 1, revision: 0 })
    await act(async () => { late({ ok: true, json: () => Promise.resolve({ stale: true }) }); await flush() })
    expect(result.current).toBeNull()
  })

  describe('after a queued edit is saved', () => {
    async function setupSaved() {
      const hook = setup()
      await waitFor(() => expect(hook.result.current).toEqual({ n: 1 }))
      global.fetch = vi.fn(() => answer({ n: 2 }))
      await act(async () => {
        enqueue('a.jpg', { apply: d => d, send: () => Promise.resolve(), failure: '' })
        await flush()
      })
      return hook
    }

    it('refetches by itself', async () => {
      const { result } = await setupSaved()
      await waitFor(() => expect(result.current).toEqual({ n: 2 }))
    })

    it('drops the saved edit once the refetch has it', async () => {
      const { result } = await setupSaved()
      await waitFor(() => expect(result.current).toEqual({ n: 2 }))
      expect(editsFor('a.jpg')).toEqual([])
    })
  })
})
