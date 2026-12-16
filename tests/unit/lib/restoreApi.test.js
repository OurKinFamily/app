import { beforeEach, describe, expect, it, vi } from 'vitest'
import { discardVersions, findMarks, restoreStatus, startRestore } from '../../../src/lib/restoreApi'

const ITEM = { path: 'archive/1951/a b.jpg' }
const ADDRESS = '/api/gallery/media/restore'
const PATH = '?path=archive%2F1951%2Fa%20b.jpg'
const answer = (body, status = 200) => Promise.resolve({
  ok: status < 400, status, json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
})

beforeEach(() => { global.fetch = vi.fn(() => answer({ state: 'none' })) })

describe('restoreApi', () => {
  it('asks for damage, faces or both', async () => {
    await findMarks(ITEM, { damage: true, faces: false })
    expect(global.fetch).toHaveBeenCalledWith(`${ADDRESS}/detect${PATH}&damage=true&faces=false`, { method: 'POST' })
  })

  it('can ask for faces without a margin', async () => {
    await findMarks(ITEM, { damage: false, faces: true, tight: true })
    expect(global.fetch.mock.lastCall[0]).toBe(`${ADDRESS}/detect${PATH}&damage=false&faces=true&tight=true`)
  })

  it('asks how far it is', async () => {
    expect(await restoreStatus(ITEM)).toEqual({ state: 'none' })
    expect(global.fetch.mock.lastCall[0]).toBe(ADDRESS + PATH)
  })

  it('starts a job with everything chosen', async () => {
    await startRestore(ITEM, { steps: ['sharpen'], protect: 'data:x' })
    const [address, options] = global.fetch.mock.lastCall
    expect(address).toBe(ADDRESS + PATH)
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ steps: ['sharpen'], protect: 'data:x' })
  })

  it('throws versions away, which has no answer to read', async () => {
    global.fetch = vi.fn(() => answer(undefined, 204))
    expect(await discardVersions(ITEM)).toBeNull()
    expect(global.fetch.mock.lastCall[1].method).toBe('DELETE')
  })

  it.each([
    ['the server’s own reason', { detail: 'The graphics card is busy.' }, 'The graphics card is busy.'],
    ['a plain sentence when the reason is a list of fields', { detail: [{ loc: ['steps'] }] }, 'That didn’t work (422).'],
    ['a plain sentence when there is no reason', undefined, 'That didn’t work (422).'],
  ])('gives %s', async (_, body, message) => {
    global.fetch = vi.fn(() => answer(body, 422))
    await expect(restoreStatus(ITEM)).rejects.toThrow(message)
  })
})
