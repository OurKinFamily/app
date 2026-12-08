import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Editing is allowed here: this is about what naming a face does once pressed.
vi.mock('../../../src/contexts/MeContext', () => ({
  useCanEditMedia: () => true,
  useMe: () => ({ isAdmin: true, canEditMedia: true, me: null, loading: false }),
  useIsAdmin: () => true,
  useCan: () => true,
}))
const { PersonScrapbook } = await import('../../../src/pages/PersonScrapbook')

const PATH = 'archive/scrapbooks/patty/page-012.jpg'
const LOOSE = [{ path: PATH, thumb_url: '/t.jpg', context_subject: 'Page 12' }]

/**
 * Stephen, 2026-12-07: faces assigned while looking through a scrapbook were
 * not saved.
 *
 * The scrapbook's Viewer opened MediaDetail with only the item and the
 * arrows. MediaDetail calls every edit with `?.()`, so the face assigner
 * opened, searched, took a click on a person, closed, and sent nothing. The
 * same bug as the life-stages strip (app 152cd92), in a second lightbox.
 */
describe('scrapbook lightbox', () => {
  let calls
  let rect

  beforeEach(() => {
    calls = []
    global.fetch = vi.fn((url, opts = {}) => {
      const u = String(url)
      calls.push({ url: u, ...opts })
      if (u.endsWith('/collections') || u.endsWith('/favorites/paths')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
      }
      if (u.endsWith('/items')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: LOOSE }) })
      }
      if (u.startsWith('/api/gallery/detail')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          path: PATH, people: [],
          unidentified: [{ face_index: 0, crop_url: '/c.jpg', bbox: [1, 2, 3, 4] }],
        }) })
      }
      if (u.startsWith('/api/people/search')) {
        return Promise.resolve({ ok: true, json: () =>
          Promise.resolve([{ id: 'p1', name: 'Patricia Young', known_as: 'Patty' }]) })
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
    })
    rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0,
    })
  })
  afterEach(() => rect.mockRestore())

  it('sends a face assignment to the api', async () => {
    render(
      <MemoryRouter initialEntries={['/people/p9/scrapbook']}>
        <Routes>
          <Route path="/people/:id" element={<Outlet context={{ person: { id: 'p9' } }} />}>
            <Route path="scrapbook" element={<PersonScrapbook />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByTitle('Page 12'))
    fireEvent.click(await screen.findByLabelText('Name this face'))
    fireEvent.change(screen.getByLabelText('Search people'), { target: { value: 'patty' } })
    // The assigner debounces its search by 250ms.
    fireEvent.click(await screen.findByText('Patricia Young', {}, { timeout: 2000 }))

    // regression(2026-12-07): Viewer never passed onAssignFace — no request at all.
    const tag = await waitFor(() => {
      const c = calls.find(x => x.url === '/api/face-tags/tag')
      expect(c).toBeTruthy()
      return c
    })
    expect(JSON.parse(tag.body)).toEqual({
      photo_path: PATH, face_index: 0, person_id: 'p1', via_guess: false,
    })
  })
})
