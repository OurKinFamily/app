import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useMediaActions } from '../../../src/lib/useMediaActions'

const ITEM = { path: 'archive/2026/a b.jpg', url: '/api/media/a.jpg', filename: 'a b.jpg' }
const EDITED = { version: 1758300000, width: 800, height: 600 }

const ok = body => Promise.resolve({ ok: true, json: () => Promise.resolve(body) })
const refused = (status = 500, body) => Promise.resolve({
  ok: false, status, json: () => (body ? Promise.resolve(body) : Promise.reject(new Error('no body'))),
})

function setup(over = {}) {
  const handlers = {
    openPath: 'archive/2026/a b.jpg',
    close: vi.fn(),
    onVersion: vi.fn(),
    onRemoved: vi.fn(),
    ...over,
  }
  return { ...handlers, ...renderHook(() => useMediaActions(handlers)) }
}

const lastCall = () => global.fetch.mock.lastCall
const bodyOf = () => JSON.parse(lastCall()[1].body)

beforeEach(() => { global.fetch = vi.fn(() => ok(EDITED)) })

describe('useMediaActions', () => {
  describe('correcting the facts', () => {
    it('sends a new date, escaping the path', async () => {
      const s = setup()
      await act(async () => { await s.result.current.redate(ITEM, { timestamp: '1974-08-03' }) })
      expect(String(lastCall()[0])).toContain('a%20b.jpg')
      expect(bodyOf()).toEqual({ timestamp: '1974-08-03' })
    })

    it('sends a new place', async () => {
      const s = setup()
      await act(async () => { await s.result.current.relocate(ITEM, { latitude: 1, longitude: 2 }) })
      expect(String(lastCall()[0])).toContain('/location')
      expect(bodyOf()).toEqual({ latitude: 1, longitude: 2 })
    })

    it.each(['redate', 'relocate'])('%s fails out loud when refused, so the lightbox can put it back', async name => {
      // regression(2026-11-30): both ignored the answer, so a refused edit
      // looked saved (app#143).
      global.fetch = vi.fn(() => refused(500))
      const s = setup()
      await act(async () => {
        await expect(s.result.current[name](ITEM, { timestamp: '1974-08-03' })).rejects.toThrow('500')
      })
    })

    it('sends a description', async () => {
      const s = setup()
      await act(async () => { await s.result.current.describe(ITEM, 'Dorothy at the lake') })
      expect(bodyOf()).toEqual({ description: 'Dorothy at the lake' })
    })

    it('says so when a description will not save', async () => {
      global.fetch = vi.fn(() => refused(409))
      const s = setup()
      await act(async () => {
        await expect(s.result.current.describe(ITEM, 'x')).rejects.toThrow('409')
      })
    })
  })

  describe('naming a face', () => {
    it('attaches the person to this photograph', async () => {
      const s = setup()
      await act(async () => { await s.result.current.assignFace({ face_index: 2 }, { id: 'p1' }) })
      expect(String(lastCall()[0])).toBe('/api/face-tags/tag')
      expect(bodyOf()).toEqual({
        photo_path: 'archive/2026/a b.jpg', face_index: 2, person_id: 'p1', via_guess: false,
      })
    })

    it('says when it is a yes to the recognizer’s own guess', async () => {
      const s = setup()
      await act(async () => {
        await s.result.current.assignFace({ face_index: 2 }, { id: 'p1' }, { viaGuess: true })
      })
      expect(bodyOf().via_guess).toBe(true)
    })

    // FastAPI answers /people with a 307 to /people/, and the redirect names
    // the API host — a different origin through the dev proxy, so the browser
    // drops it and naming a new person silently did nothing.
    it('adds a new person at the URL that does not redirect', async () => {
      const s = setup()
      await act(async () => { await s.result.current.createPerson({ face_index: 0 }, 'Dorothy') })
      const created = global.fetch.mock.calls[0]
      expect(created[0]).toBe('/api/people/')
      expect(JSON.parse(created[1].body)).toEqual({ name: 'Dorothy' })
    })

    it('gives the face to the person it just added', async () => {
      global.fetch = vi.fn()
        .mockResolvedValueOnce(ok({ id: 'new1' }))
        .mockResolvedValueOnce(ok({}))
      const s = setup()
      await act(async () => { await s.result.current.createPerson({ face_index: 0 }, 'Dorothy') })
      expect(bodyOf().person_id).toBe('new1')
    })

    it('fails, without trying to assign, when the person could not be added', async () => {
      // app#143: the lightbox shows the new name first; only a throw puts it back.
      global.fetch = vi.fn(() => refused(400))
      const s = setup()
      await act(async () => {
        await expect(s.result.current.createPerson({ face_index: 0 }, 'Dorothy')).rejects.toThrow('400')
      })
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    it('does not assign when the answer carries no person', async () => {
      global.fetch = vi.fn(() => ok({}))
      const s = setup()
      await act(async () => { await s.result.current.createPerson({ face_index: 0 }, 'Dorothy') })
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    it('takes a name back off', async () => {
      const s = setup()
      await act(async () => { await s.result.current.unassignFace({ id: 'p1', face_index: 3 }) })
      expect(String(lastCall()[0])).toBe('/api/face-tags/untag')
      expect(bodyOf()).toEqual({ photo_path: 'archive/2026/a b.jpg', face_index: 3, person_id: 'p1' })
    })

    it('takes somebody off the whole photo when no face is theirs', async () => {
      const s = setup()
      await act(async () => { await s.result.current.unassignFace({ id: 'p1' }) })
      expect(bodyOf()).toEqual({ photo_path: 'archive/2026/a b.jpg', face_index: null, person_id: 'p1' })
    })

    it('says so when a name cannot be taken off', async () => {
      global.fetch = vi.fn(() => refused(404))
      const s = setup()
      await act(async () => {
        await expect(s.result.current.unassignFace({ id: 'p1', face_index: 3 })).rejects.toThrow('404')
      })
    })

    it('sets a face aside as nobody', async () => {
      const s = setup()
      await act(async () => { await s.result.current.dismissFace({ face_index: 1 }) })
      expect(String(lastCall()[0])).toBe('/api/face-tags/dismiss')
      expect(bodyOf()).toEqual({ photo_path: 'archive/2026/a b.jpg', face_indexes: [1] })
    })

    it('brings a dismissed face back', async () => {
      const s = setup()
      await act(async () => { await s.result.current.dismissFace({ face_index: 1 }, true) })
      expect(String(lastCall()[0])).toBe('/api/face-tags/undismiss')
    })

    describe('turning down a guess', () => {
      it('records it against the person, not the face', async () => {
        // The face is still somebody — just not her. Rejecting teaches the
        // brain so the same wrong guess is not offered again, and leaves the
        // face in the queue for whoever it really is.
        const s = setup()
        await act(async () => { await s.result.current.rejectGuess({ face_index: 2 }, 'p9') })
        expect(String(lastCall()[0])).toBe('/api/face-tags/reject')
        expect(bodyOf()).toEqual({
          photo_path: 'archive/2026/a b.jpg', face_indexes: [2], person_id: 'p9',
        })
      })

      it('raises when the server refuses', async () => {
        const s = setup()
        global.fetch = vi.fn(() => refused(500))
        await act(async () => {
          await expect(s.result.current.rejectGuess({ face_index: 2 }, 'p9')).rejects.toThrow('500')
        })
      })
    })
  })

  describe('hiding from the gallery', () => {
    it('sends the photo and which way, and says whether it worked', async () => {
      const s = setup()
      let ok
      await act(async () => { ok = await s.result.current.setHidden(ITEM, true) })
      expect(ok).toBe(true)
      const [url, init] = global.fetch.mock.calls[0]
      expect(url).toBe('/api/gallery/media/hidden')
      expect(JSON.parse(init.body)).toEqual({ paths: ['archive/2026/a b.jpg'], hidden: true })
    })

    it('reports a refusal', async () => {
      global.fetch = vi.fn(() => refused(403))
      const s = setup()
      let ok
      await act(async () => { ok = await s.result.current.setHidden(ITEM, false) })
      expect(ok).toBe(false)
    })
  })

  describe('changing the picture itself', () => {
    // The file keeps its URL, so without a new token the browser goes on
    // showing the copy it already has. Closing the lightbox only hid the stale
    // image; reopening served the same bytes.
    it.each([
      ['rotate', s => s.rotate(ITEM, { angle: 90 })],
      ['crop', s => s.crop(ITEM, { x: 0, y: 0, w: 100, h: 100 })],
      ['tone', s => s.tone(ITEM, { shadows: 0.1, midtones: 0, highlights: -0.1 })],
      ['restoreApply', s => s.restoreApply(ITEM)],
      ['backToOriginal', s => s.backToOriginal(ITEM)],
    ])('gives the page a new token after %s', async (_, run) => {
      const s = setup()
      await act(async () => { await run(s.result.current) })
      expect(s.onVersion).toHaveBeenCalledWith('archive/2026/a b.jpg', {
        version: 1758300000, width: 800, height: 600, aspect: 800 / 600,
      })
    })

    // Rotating swaps the dimensions, and the grid packs rows by aspect.
    it('carries the new shape, not just the token', async () => {
      global.fetch = vi.fn(() => ok({ version: 2, width: 600, height: 800 }))
      const s = setup()
      await act(async () => { await s.result.current.rotate(ITEM, { angle: 90 }) })
      expect(s.onVersion.mock.lastCall[1].aspect).toBe(600 / 800)
    })

    it('turns it a quarter at a time', async () => {
      const s = setup()
      await act(async () => { await s.result.current.rotate(ITEM, { angle: 90 }) })
      expect(String(global.fetch.mock.calls[0][0])).toContain('degrees=90')
    })

    it('tilts through the crop, which keeps the original', async () => {
      const s = setup()
      await act(async () => { await s.result.current.rotate(ITEM, { angle: -3, width: 1000, height: 800 }) })
      expect(global.fetch).toHaveBeenCalledTimes(1)
      expect(lastCall()[0]).toContain('/media/crop?')
      expect(lastCall()[0]).toContain('angle=-3')
    })

    // The trim has to be worked out on the shape the quarter turn left.
    it('turns the quarter first, then tilts what that made', async () => {
      global.fetch = vi.fn(() => ok({ version: 2, width: 800, height: 1000 }))
      const s = setup()
      await act(async () => { await s.result.current.rotate(ITEM, { angle: 95, width: 1000, height: 800 }) })
      const [first, second] = global.fetch.mock.calls.map(c => new URL(c[0], 'http://x').searchParams)
      expect(first.get('degrees')).toBe('90')
      expect(second.get('angle')).toBe('5')
      expect(Number(second.get('h'))).toBeGreaterThan(Number(second.get('w')))
    })

    it('says how much was saved when only the tilt fails', async () => {
      global.fetch = vi.fn()
        .mockReturnValueOnce(ok(EDITED)).mockReturnValueOnce(refused(500))
      const s = setup()
      await act(async () => {
        await expect(s.result.current.rotate(ITEM, { angle: 95 })).rejects.toMatchObject({ turned: 90 })
      })
      expect(s.onVersion).toHaveBeenCalledTimes(1)
    })

    it('sends the rectangle and any straightening together', async () => {
      const s = setup()
      await act(async () => {
        await s.result.current.crop(ITEM, { x: 10, y: 20, w: 300, h: 400, angle: 2.5 })
      })
      const url = String(global.fetch.mock.calls[0][0])
      expect(url).toContain('w=300')
      expect(url).toContain('angle=2.5')
    })

    it('sends no angle as zero rather than nothing', async () => {
      const s = setup()
      await act(async () => { await s.result.current.crop(ITEM, { x: 0, y: 0, w: 1, h: 1 }) })
      expect(String(global.fetch.mock.calls[0][0])).toContain('angle=0')
    })

    it.each([
      ['crop', s => s.crop(ITEM, { x: 0, y: 0, w: 1, h: 1 })],
      ['backToOriginal', s => s.backToOriginal(ITEM)],
    ])('leaves the picture alone when %s is refused', async (_, run) => {
      global.fetch = vi.fn(() => refused(422))
      const s = setup()
      await act(async () => { await run(s.result.current) })
      expect(s.onVersion).not.toHaveBeenCalled()
    })

    it.each([
      ['rotate', s => s.rotate(ITEM, { angle: 90 })],
      ['tone', s => s.tone(ITEM, { shadows: 0, midtones: 0, highlights: 0 })],
      ['restoreApply', s => s.restoreApply(ITEM)],
      ['showVersion', s => s.showVersion(ITEM, 'color')],
    ])('says so when %s is refused', async (_, run) => {
      global.fetch = vi.fn(() => refused(500))
      const s = setup()
      await act(async () => {
        await expect(run(s.result.current)).rejects.toThrow('500')
      })
    })
  })

  describe('repaired, sharpened and color versions', () => {
    it.each([
      ['keeps one at the contrast chosen', s => s.restoreApply(ITEM, 'color2', 75), 'restore/apply', { choice: 'color2', contrast: '75' }],
      ['keeps one as it was previewed', s => s.restoreApply(ITEM, 'repaired'), 'restore/apply', { choice: 'repaired', contrast: '50' }],
      ['shows a kept one everywhere', s => s.showVersion(ITEM, 'original'), 'media/show', { version: 'original' }],
    ])('%s', async (_, run, address, sent) => {
      const s = setup()
      await act(async () => { await run(s.result.current) })
      const url = new URL(lastCall()[0], 'http://x')
      expect(url.pathname).toContain(address)
      expect(Object.fromEntries(url.searchParams)).toEqual({ path: ITEM.path, ...sent })
      expect(s.onVersion).toHaveBeenCalled()
    })

    // "Busy" and "not there any more" call for different things from the reader.
    it.each([
      ['restoreApply', s => s.restoreApply(ITEM, 'color1')],
      ['showVersion', s => s.showVersion(ITEM, 'color')],
    ])('passes the server’s own reason along from %s', async (_, run) => {
      global.fetch = vi.fn(() => refused(404, { detail: 'It isn’t there any more.' }))
      const s = setup()
      await act(async () => { await expect(run(s.result.current)).rejects.toThrow('It isn’t there any more.') })
      expect(s.onVersion).not.toHaveBeenCalled()
    })
  })

  describe('deleting one', () => {
    // A deleted photograph that sits in the grid until a reload invites a
    // second delete on something already gone.
    it('tells the page and closes the viewer', async () => {
      const s = setup()
      await act(async () => { await s.result.current.remove(ITEM) })
      expect(s.onRemoved).toHaveBeenCalledWith('archive/2026/a b.jpg')
      expect(s.close).toHaveBeenCalled()
    })

    it('leaves the tile in place when the delete is refused', async () => {
      global.fetch = vi.fn(() => refused(403))
      const s = setup()
      await act(async () => { await s.result.current.remove(ITEM) })
      expect(s.onRemoved).not.toHaveBeenCalled()
      expect(s.close).not.toHaveBeenCalled()
    })

    it('copes when no page is listening for removals', async () => {
      const s = setup({ onRemoved: undefined })
      await act(async () => { await s.result.current.remove(ITEM) })
      expect(s.close).toHaveBeenCalled()
    })

    describe('and carrying on through a set', () => {
      it('moves to the next photograph instead of closing', async () => {
        // Clearing out a run of near-duplicates is the main reason anybody
        // deletes from in here. Closing each time means finding your place
        // again.
        const advance = vi.fn(() => true)
        const s = setup({ advance })
        await act(async () => { await s.result.current.remove(ITEM) })
        expect(advance).toHaveBeenCalledWith('archive/2026/a b.jpg')
        expect(s.close).not.toHaveBeenCalled()
      })

      it('closes when that was the last one in the set', async () => {
        const s = setup({ advance: vi.fn(() => false) })
        await act(async () => { await s.result.current.remove(ITEM) })
        expect(s.close).toHaveBeenCalled()
      })

      it('does not move anywhere when the delete was refused', async () => {
        const advance = vi.fn(() => true)
        global.fetch = vi.fn(() => refused(403))
        const s = setup({ advance })
        await act(async () => { await s.result.current.remove(ITEM) })
        expect(advance).not.toHaveBeenCalled()
      })

      it('tells the page before moving on', async () => {
        // The page needs to drop the tile first; `advance` works out where to
        // go from the list as it stands before that lands.
        const order = []
        const s = setup({
          onRemoved: vi.fn(() => order.push('removed')),
          advance: vi.fn(() => { order.push('advanced'); return true }),
        })
        await act(async () => { await s.result.current.remove(ITEM) })
        expect(order).toEqual(['removed', 'advanced'])
      })
    })
  })

  describe('downloading one', () => {
    // The file's name comes from the api (Content-Disposition), so the
    // anchor only says "download", and where to fetch it from.
    it.each([
      ['share', undefined],
      ['share', 'share'],
      ['original', 'original'],
    ])('fetches the %s copy', async (kind, asked) => {
      let href
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(function named() { href = this.getAttribute('href') })
      const s = setup()
      await act(async () => { s.result.current.download(ITEM, asked) })
      expect(href).toBe(`/api/media/download/${kind}/archive/2026/a b.jpg`)
      click.mockRestore()
    })
  })
})
