import { describe, it, expect, vi, beforeEach } from 'vitest'
import { changesBy, changesTo, undoChange, undoBatch } from '../../../src/lib/changes'

function respond(status, body) {
  globalThis.fetch = vi.fn(() => Promise.resolve({
    ok: status < 400, status,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  }))
}

describe('the change log client', () => {
  beforeEach(() => { vi.restoreAllMocks() })

  it('asks for one account’s changes', async () => {
    respond(200, { changes: [{ id: 1 }] })
    expect(await changesBy('u 1')).toEqual([{ id: 1 }])
    expect(fetch).toHaveBeenCalledWith('/api/changes?by_user=u%201', undefined)
  })

  it('asks for one photo’s history', async () => {
    respond(200, { changes: [] })
    await changesTo('archive/a b.jpg')
    expect(fetch).toHaveBeenCalledWith('/api/changes?photo=archive%2Fa%20b.jpg', undefined)
  })

  it('undoes one change, or a batch', async () => {
    respond(200, { undone: 4 })
    expect(await undoChange(4)).toEqual({ undone: 4 })
    expect(fetch).toHaveBeenCalledWith('/api/changes/4/undo', { method: 'POST' })
    respond(200, { undone: [1], skipped: [] })
    await undoBatch('abc')
    expect(fetch).toHaveBeenCalledWith('/api/changes/batch/abc/undo', { method: 'POST' })
  })

  it('says who got there first when undo is refused', async () => {
    respond(409, { detail: { message: 'Changed again since.', newer: { by_name: 'Cayce' } } })
    await expect(undoChange(4)).rejects.toMatchObject({ message: 'Changed again since.', status: 409, newer: { by_name: 'Cayce' } })
  })

  it('passes a plain refusal through', async () => {
    respond(403, { detail: 'Not allowed' })
    await expect(undoChange(4)).rejects.toMatchObject({ message: 'Not allowed', newer: null })
  })

  it('falls back to a general message', async () => {
    respond(500)
    await expect(changesBy('u')).rejects.toThrow('That didn’t work')
    respond(500, { detail: {} })
    await expect(changesBy('u')).rejects.toThrow('That didn’t work')
  })
})
