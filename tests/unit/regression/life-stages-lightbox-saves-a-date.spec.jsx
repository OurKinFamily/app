import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Editing is allowed here: this is about what saving does once pressed.
vi.mock('../../../src/contexts/MeContext', () => ({
  useCanEditMedia: () => true,
  useMe: () => ({ isAdmin: true, canEditMedia: true, me: null, loading: false }),
  useIsAdmin: () => true,
  useCan: () => true,
}))
vi.mock('../../../src/lib/usePersonPermissions', () => ({ usePersonPermissions: () => ({ lifeStages: true }) }))
const { LifeStages } = await import('../../../src/ui/LifeStages')

const PATH = 'archive/1921/06/1921-06-06_12-00-00_002.jpg'
const STAGES = [{ bucket: '21', age_text: 'Age 21', thumb_url: '/t.jpg', url: '/m.jpg', path: PATH, count: 1, locked: false }]

/**
 * Stephen, 2026-12-01: on Shooshan's page, opening a photo from "Reeling in
 * the years" and changing its date did nothing.
 *
 * LifeStages opened its own MediaDetail and gave it only the item and the
 * arrows. The info panel still offers the date editor (that's a permission,
 * not a prop), and calls `onRedate?.()` on save — so the editor opened,
 * accepted a date, closed, and sent nothing.
 */
describe('reeling in the years lightbox', () => {
  let calls
  let rect

  beforeEach(() => {
    calls = []
    global.fetch = vi.fn((url, opts = {}) => {
      const u = String(url)
      calls.push({ url: u, ...opts })
      if (u.includes('/life-stages')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ buckets: STAGES }) })
      }
      if (u.includes('/place-shortcuts')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
      }
      if (u.startsWith('/api/gallery/detail')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          path: PATH, people: [], unidentified: [], timestamp: { value: '1921-06-06T12:00:00Z', precision: 'day' },
        }) })
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
    })
    rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0,
    })
  })
  afterEach(() => rect.mockRestore())

  it('sends a new date to the api', async () => {
    render(<MemoryRouter><LifeStages personId="p1" /></MemoryRouter>)
    fireEvent.mouseEnter((await screen.findByAltText('Age 21')).closest('figure'))
    fireEvent.click(screen.getByLabelText('View Age 21 larger'))

    // The date row: its text, then up to the row that holds its Edit button.
    const dateRow = (await screen.findByText(/June 6, 1921/)).parentElement.parentElement
    fireEvent.click(within(dateRow).getByLabelText('Edit'))
    fireEvent.change(await screen.findByLabelText('Date taken'), { target: { value: '1919-06-06' } })
    fireEvent.click(screen.getByText('Save'))

    // regression(2026-12-01): LifeStages never passed onRedate — no request at all.
    const save = await waitFor(() => {
      const c = calls.find(x => x.url.startsWith('/api/gallery/media?path=') && x.method === 'PATCH')
      expect(c).toBeTruthy()
      return c
    })
    expect(decodeURIComponent(save.url)).toContain(PATH)
  })
})
