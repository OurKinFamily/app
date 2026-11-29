import { describe, it, expect, vi } from 'vitest'
import { getTrash, restoreFromTrash } from '../../../src/lib/trash'

function respond(status, body) {
  globalThis.fetch = vi.fn(() => Promise.resolve({
    ok: status < 400, status,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  }))
}

describe('trash', () => {
  it('lists what was deleted', async () => {
    respond(200, { items: [{ path: 'a.jpg' }] })
    expect(await getTrash()).toEqual([{ path: 'a.jpg' }])
  })

  it('restores one photo by path', async () => {
    respond(200, { restored: true })
    await restoreFromTrash('archive/a b.jpg')
    expect(fetch).toHaveBeenCalledWith('/api/gallery/trash/restore?path=archive%2Fa%20b.jpg', { method: 'POST' })
  })

  it('says why a restore was refused', async () => {
    respond(409, { detail: 'Another photo now sits at that path' })
    await expect(restoreFromTrash('a.jpg')).rejects.toThrow('Another photo now sits')
  })

  it('falls back to a general message', async () => {
    respond(500)
    await expect(getTrash()).rejects.toThrow('That didn’t work')
  })
})
