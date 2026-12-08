import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SearchMenu } from '../../../src/ui/SearchMenu'

const GROUPS = [
  { key: 'people', total: 2, items: [
    { id: 'p1', title: 'Austen S C Ward', thumb: 'faces/a.jpg' },
    { id: 'p2', title: 'Austin Troll', subtitle: '“Aussie”' },
  ] },
  { key: 'places', total: 1, items: [{ id: 'Austin, TX', title: 'Austin, TX', subtitle: '11 photos' }] },
  { key: 'albums', total: 23, items: [{ id: 'a1', title: 'Austin, TX — April 2013', thumb: 'archive/x.jpg', samples: ['archive/s1.jpg', 'archive/s2.jpg'] }] },
  { key: 'groups', total: 0, items: [] },
]

function setupMenu(props = {}) {
  const handlers = { onPick: vi.fn(), onOpenPage: vi.fn(), onSeeAll: vi.fn(), onAdvanced: vi.fn(), onActive: vi.fn() }
  render(<SearchMenu query="aust" groups={GROUPS} {...handlers} {...props} />)
  return handlers
}

describe('SearchMenu', () => {
  it('heads each kind that has matches and hides the empty ones', () => {
    setupMenu()
    expect(screen.getByText('People')).toBeInTheDocument()
    expect(screen.getByText('Places')).toBeInTheDocument()
    expect(screen.getByText('Albums')).toBeInTheDocument()
    expect(screen.queryByText('Groups')).toBeNull()
  })

  it('bolds the letters typed', () => {
    setupMenu()
    expect(screen.getAllByText('Aust', { selector: 'b' })).toHaveLength(4)
  })

  it('offers the rest of a kind only when there is more of it', () => {
    const { onSeeAll } = setupMenu()
    expect(screen.queryByText(/See all 2\b/)).toBeNull()
    fireEvent.mouseDown(screen.getByText(/See all 23/))
    expect(onSeeAll).toHaveBeenCalledWith('albums')
  })

  it('marks the row the keyboard is on, counting straight down', () => {
    setupMenu({ active: 2 })
    const selected = screen.getAllByRole('option').filter(o => o.getAttribute('aria-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(selected[0]).toHaveTextContent('Austin, TX11 photos')
  })

  it('hands back the kind and item picked', () => {
    const { onPick } = setupMenu()
    fireEvent.mouseDown(screen.getByText('Troll', { exact: false }))
    expect(onPick).toHaveBeenCalledWith('people', GROUPS[0].items[1])
  })

  it('reports the row the mouse is over', () => {
    const { onActive } = setupMenu()
    fireEvent.mouseEnter(screen.getAllByRole('option')[3])
    expect(onActive).toHaveBeenCalledWith(3)
  })

  it('opens advanced search from the foot', () => {
    const { onAdvanced } = setupMenu()
    fireEvent.mouseDown(screen.getByText('Advanced search'))
    expect(onAdvanced).toHaveBeenCalled()
  })

  it('shows a face for a person with one and initials for one without', () => {
    setupMenu()
    const rows = screen.getAllByRole('option')
    expect(rows[0].querySelector('img')).toHaveAttribute('src', expect.stringContaining('/api/media/faces/a.jpg'))
    expect(rows[1]).toHaveTextContent(/^AT/)
  })

  it('says so when nothing matches, and still offers advanced search', () => {
    setupMenu({ query: 'xyzzy', groups: [] })
    expect(screen.getByText('Nothing in the archive matches “xyzzy”.')).toBeInTheDocument()
    expect(screen.getByText('Advanced search')).toBeInTheDocument()
  })

  it('puts a few of a row\'s photographs beside it', () => {
    setupMenu()
    const album = screen.getAllByRole('option')[3]
    const srcs = [...album.querySelectorAll('img')].map(i => i.getAttribute('src'))
    expect(srcs.filter(s => s.includes('/thumb/s'))).toHaveLength(2)
  })

  describe('a person row', () => {
    it('has a chevron to their page, which does not also pick the row', () => {
      const { onOpenPage, onPick } = setupMenu()
      fireEvent.mouseDown(screen.getByRole('button', { name: 'Open Austin Troll’s page' }))
      expect(onOpenPage).toHaveBeenCalledWith('people', GROUPS[0].items[1])
      expect(onPick).not.toHaveBeenCalled()
    })

    it('is the only kind with one', () => {
      setupMenu()
      expect(screen.getAllByRole('button', { name: /’s page$/ })).toHaveLength(2)
    })
  })
})
