import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import {
  enqueue, editsFor, savedUpTo, settle, settledCount, anyInFlight,
  subscribe, onEditFailed, withPending, usePendingEdits, useSettledCount, _reset,
} from '../../../src/lib/pendingEdits'

/** A request the test answers by hand, in whatever order it likes. */
function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const flush = () => new Promise(r => setTimeout(r, 0))

/** An edit that appends `tag` to detail.tags, sent when the test says. */
function setupEdit(path, tag, log = []) {
  const req = deferred()
  const send = vi.fn(() => { log.push(`sent ${tag}`); return req.promise })
  enqueue(path, {
    apply: d => ({ ...d, tags: [...(d.tags || []), tag] }),
    send,
    failure: `Couldn't tag ${tag} — put back`,
  })
  return { req, send }
}

beforeEach(() => _reset())

describe('pendingEdits', () => {
  describe('showing an edit', () => {
    it('applies it to the detail before the server answers', () => {
      setupEdit('a.jpg', 'Margaret')
      expect(withPending({ tags: [] }, editsFor('a.jpg')).tags).toEqual(['Margaret'])
    })

    it('stacks several edits in the order made', () => {
      setupEdit('a.jpg', 'Margaret')
      setupEdit('a.jpg', 'Henry')
      expect(withPending({}, editsFor('a.jpg')).tags).toEqual(['Margaret', 'Henry'])
    })

    it('leaves a detail with nothing pending alone', () => {
      const d = { tags: [] }
      expect(withPending(d, editsFor('a.jpg'))).toBe(d)
    })

    it('leaves a missing detail missing', () => {
      setupEdit('a.jpg', 'Margaret')
      expect(withPending(null, editsFor('a.jpg'))).toBeNull()
    })

    it('hands back the same list until something changes', () => {
      setupEdit('a.jpg', 'Margaret')
      expect(editsFor('a.jpg')).toBe(editsFor('a.jpg'))
    })
  })

  describe('saving in turn', () => {
    it('sends edits to one photograph one at a time, in order', async () => {
      // A slow first save must not be overtaken by a later one, or the
      // later value lands first and the earlier one overwrites it.
      const log = []
      const first = setupEdit('a.jpg', 'Margaret', log)
      setupEdit('a.jpg', 'Henry', log)
      await flush()
      expect(log).toEqual(['sent Margaret'])
      first.req.resolve()
      await flush()
      expect(log).toEqual(['sent Margaret', 'sent Henry'])
    })

    it('does not make one photograph wait for another', async () => {
      const log = []
      setupEdit('a.jpg', 'Margaret', log)
      setupEdit('b.jpg', 'Henry', log)
      await flush()
      expect(log).toEqual(['sent Margaret', 'sent Henry'])
    })
  })

  describe('when one edit among several fails', () => {
    async function setupFailure() {
      const heard = []
      onEditFailed(m => heard.push(m))
      const edits = ['Margaret', 'Henry', 'Amelia'].map(t => setupEdit('a.jpg', t))
      edits[0].req.resolve(); await flush()
      edits[1].req.reject(new Error('500')); await flush()
      edits[2].req.resolve(); await flush()
      return heard
    }

    it('puts back only that one', async () => {
      await setupFailure()
      expect(withPending({}, editsFor('a.jpg')).tags).toEqual(['Margaret', 'Amelia'])
    })

    it('says which one, in its own words', async () => {
      expect(await setupFailure()).toEqual(["Couldn't tag Henry — put back"])
    })

    it('still sends the edits after it', async () => {
      const heard = []
      onEditFailed(m => heard.push(m))
      const a = setupEdit('a.jpg', 'Margaret')
      const b = setupEdit('a.jpg', 'Henry')
      a.req.reject(new Error('500')); await flush()
      expect(b.send).toHaveBeenCalled()
    })
  })

  describe('after a save', () => {
    it('keeps the saved edit showing until the refetch lands', async () => {
      // Dropping it at once flickered the old value back for the length of
      // the refetch.
      const a = setupEdit('a.jpg', 'Margaret')
      a.req.resolve(); await flush()
      expect(editsFor('a.jpg')).toHaveLength(1)
    })

    it('says it is time to refetch once the queue is empty', async () => {
      const a = setupEdit('a.jpg', 'Margaret')
      const b = setupEdit('a.jpg', 'Henry')
      a.req.resolve(); await flush()
      expect(settledCount('a.jpg')).toBe(0)
      b.req.resolve(); await flush()
      expect(settledCount('a.jpg')).toBe(1)
    })

    it('does not ask for a refetch when nothing was saved', async () => {
      onEditFailed(() => {})
      const a = setupEdit('a.jpg', 'Margaret')
      a.req.reject(new Error('500')); await flush()
      expect(settledCount('a.jpg')).toBe(0)
    })

    it('drops the saved edits a refetch now contains, and no others', async () => {
      const a = setupEdit('a.jpg', 'Margaret')
      a.req.resolve(); await flush()
      const upTo = savedUpTo('a.jpg')
      setupEdit('a.jpg', 'Henry')
      settle('a.jpg', upTo)
      expect(withPending({}, editsFor('a.jpg')).tags).toEqual(['Henry'])
    })

    it('forgets the photograph once nothing is left', async () => {
      const a = setupEdit('a.jpg', 'Margaret')
      a.req.resolve(); await flush()
      settle('a.jpg', savedUpTo('a.jpg'))
      expect(editsFor('a.jpg')).toEqual([])
    })

    it('does nothing when the refetch holds nothing new', () => {
      setupEdit('a.jpg', 'Margaret')
      const before = editsFor('a.jpg')
      settle('a.jpg', savedUpTo('a.jpg'))
      expect(editsFor('a.jpg')).toBe(before)
    })

    it('settles a photograph it has never heard of', () => {
      expect(() => settle('nope.jpg', 9)).not.toThrow()
    })
  })

  describe('saves still on their way', () => {
    it('are in flight until the server answers', async () => {
      // What the page asks before letting the reader leave.
      const a = setupEdit('a.jpg', 'Margaret')
      expect(anyInFlight()).toBe(true)
      a.req.resolve(); await flush()
      expect(anyInFlight()).toBe(false)
    })

    it('survive moving on to another photograph', async () => {
      // Closing the lightbox or paging on unmounts nothing the queue needs.
      const a = setupEdit('a.jpg', 'Margaret')
      setupEdit('b.jpg', 'Henry')
      a.req.resolve(); await flush()
      expect(a.send).toHaveBeenCalledTimes(1)
      expect(anyInFlight()).toBe(true)
    })

    it('are none when nothing was ever queued', () => {
      expect(anyInFlight()).toBe(false)
    })
  })

  describe('listening', () => {
    it('tells subscribers when the edits change, until they leave', () => {
      const fn = vi.fn()
      const off = subscribe(fn)
      setupEdit('a.jpg', 'Margaret')
      off()
      setupEdit('a.jpg', 'Henry')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('stops telling a failure listener that has left', async () => {
      const fn = vi.fn()
      onEditFailed(fn)()
      const a = setupEdit('a.jpg', 'Margaret')
      a.req.reject(new Error('500')); await flush()
      expect(fn).not.toHaveBeenCalled()
    })
  })

  describe('the hooks', () => {
    it('re-render with the edits for their photograph', () => {
      const { result } = renderHook(() => usePendingEdits('a.jpg'))
      act(() => { setupEdit('a.jpg', 'Margaret') })
      expect(result.current).toHaveLength(1)
    })

    it('re-render when a photograph settles', async () => {
      const { result } = renderHook(() => useSettledCount('a.jpg'))
      let a
      act(() => { a = setupEdit('a.jpg', 'Margaret') })
      await act(async () => { a.req.resolve(); await flush() })
      expect(result.current).toBe(1)
    })
  })
})
