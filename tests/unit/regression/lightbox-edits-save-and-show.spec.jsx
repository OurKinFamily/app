import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SuggestionPhoto } from '../../../src/ui/faces/SuggestionPhoto'

// Editing is allowed here: this is about what saving does once pressed.
vi.mock('../../../src/contexts/MeContext', () => ({
  useCanEditMedia: () => true,
  useMe: () => ({ isAdmin: true, canEditMedia: true, me: null, loading: false }),
  useIsAdmin: () => true,
  useCan: () => true,
}))

const PATH = 'archive/2026/11/2026-11-26_16-46-03_001.jpg'

/**
 * Two lightbox bugs, found the day the change log arrived:
 *
 * 1. A caption typed into the info panel went nowhere. MediaDetail took
 *    `onDescribe` from the page and never handed it to the panel, which calls
 *    it with `?.()` — so saving was silent and sent no request.
 * 2. A saved date or place didn't show until the page was reloaded. The panel
 *    refetches only when `revision` goes up, and only face changes bumped it.
 */
describe('editing in the lightbox', () => {
  let calls
  let rect

  beforeEach(() => {
    calls = []
    let caption = null
    global.fetch = vi.fn((url, opts = {}) => {
      const u = String(url)
      calls.push({ url: u, ...opts })
      if (u.startsWith('/api/gallery/media/description')) caption = JSON.parse(opts.body).description
      if (u.startsWith('/api/gallery/detail')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          path: PATH, people: [], unidentified: [], description: caption,
        }) })
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
    })
    rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0,
    })
  })
  afterEach(() => rect.mockRestore())

  const detailFetches = () => calls.filter(c => c.url.startsWith('/api/gallery/detail')).length

  it('sends a caption to the api and shows it without a reload', async () => {
    render(<MemoryRouter><SuggestionPhoto path={PATH} onClose={() => {}} /></MemoryRouter>)
    const box = await screen.findByPlaceholderText('Add a description')
    await waitFor(() => expect(detailFetches()).toBe(1))

    fireEvent.change(box, { target: { value: 'Lake day' } })
    fireEvent.blur(box)

    // regression(2026-11-29): MediaDetail dropped onDescribe — no request at all.
    const save = await waitFor(() => {
      const c = calls.find(x => x.url.startsWith('/api/gallery/media/description'))
      expect(c).toBeTruthy()
      return c
    })
    expect(save.method).toBe('PATCH')
    expect(JSON.parse(save.body)).toEqual({ description: 'Lake day' })
    // regression(2026-11-29): the panel never refetched after an edit.
    await waitFor(() => expect(detailFetches()).toBe(2))
  })
})
