import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../../src/contexts/MeContext', () => ({
  useCanEditMedia: () => false,
  useMe: () => ({ isAdmin: false, canEditMedia: false, me: null, loading: false }),
  useIsAdmin: () => false,
  useCan: () => true,
}))
const { PersonScrapbook } = await import('../../../src/pages/PersonScrapbook')

/**
 * Stephen, 2026-12-08: a collection's story (the long paragraph about it) was
 * saved and never shown. The page rendered only the one-line description, so
 * the summary of Jimmy's album sat in the graph where nobody could read it.
 */
describe('a collection page', () => {
  beforeEach(() => {
    global.fetch = vi.fn(url => {
      const u = String(url)
      if (u === '/api/collections/c1') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          id: 'c1', name: 'The Sounds of My Life, Vol. 1',
          description: 'Seventeen tracks.', story: 'Twelve songs and **a story**.', children: [],
        }) })
      }
      if (u.endsWith('/items')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [] }) })
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
    })
  })

  it('shows the story under the description', async () => {
    render(
      <MemoryRouter initialEntries={['/people/p9/scrapbook/c1']}>
        <Routes>
          <Route path="/people/:id" element={<Outlet context={{ person: { id: 'p9' } }} />}>
            <Route path="scrapbook/:collectionId" element={<PersonScrapbook />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Seventeen tracks.')).toBeInTheDocument()
    // regression(2026-12-08): story was never rendered.
    expect(await screen.findByText('a story')).toBeInTheDocument()
  })
})
