import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { HeaderSearch } from '../../../src/ui/HeaderSearch'

const ANSWER = q => ({
  q,
  groups: [
    { key: 'people', total: 1, items: [{ id: 'p1', title: 'Austen S C Ward' }] },
    { key: 'places', total: 1, items: [{ id: 'Austin|TX', title: 'Austin, TX', city: 'Austin', state: 'TX' }] },
    { key: 'albums', total: 9, items: [{ id: 'a1', title: 'Austin, TX — April 2013' }] },
    { key: 'groups', total: 1, items: [{ id: 'g1', title: 'Austin Soccer' }] },
    { key: 'places', total: 2, items: [
      { id: 'sandown house', title: 'Sandown house', spot: 'sandown house' },
      { id: 'pl1', title: 'Didi’s house', place_id: 'pl1' },
    ] },
  ],
})

function Where() {
  const { pathname, search } = useLocation()
  return <output aria-label="where">{pathname + search}</output>
}

function setupSearch(route = '/') {
  const fetch = vi.fn(async url => {
    const q = new URL(url, 'http://t').searchParams.get('q')
    return { ok: true, json: async () => ANSWER(q) }
  })
  global.fetch = fetch
  render(
    <MemoryRouter initialEntries={[route]}>
      <HeaderSearch />
      <Routes><Route path="*" element={<Where />} /></Routes>
    </MemoryRouter>,
  )
  const box = screen.getByRole('combobox', { name: 'Search your archive' })
  return { fetch, box }
}

async function typeInto(box, text) {
  fireEvent.focus(box)
  fireEvent.change(box, { target: { value: text } })
  await act(async () => { vi.advanceTimersByTime(200) })
}

describe('HeaderSearch', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers(); delete global.fetch })

  it('waits for two letters before asking', async () => {
    const { fetch, box } = setupSearch()
    await typeInto(box, 'a')
    expect(fetch).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('asks once the typing pauses, and shows the menu', async () => {
    const { fetch, box } = setupSearch()
    await typeInto(box, 'aust')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][0]).toBe('/api/lookup?q=aust&per=4')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('narrows the gallery to what Enter lands on, the first match if none is chosen', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByLabelText('where')).toHaveTextContent('/?person_ids=p1')
    expect(box).toHaveValue('')
  })

  it('opens the person’s page from the chevron', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Open Austen S C Ward’s page' }))
    expect(screen.getByLabelText('where')).toHaveTextContent('/people/p1')
  })

  describe('already on the gallery', () => {
    it('adds a person to the place already chosen', async () => {
      const { box } = setupSearch('/?city=Plaistow&state=NH')
      await typeInto(box, 'aust')
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(screen.getByLabelText('where')).toHaveTextContent('/?city=Plaistow&state=NH&person_ids=p1')
    })

    it('adds a person to the people already chosen, once', async () => {
      const { box } = setupSearch('/?person_ids=p9')
      await typeInto(box, 'aust')
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(screen.getByLabelText('where')).toHaveTextContent('/?person_ids=p9%2Cp1')
    })

    it('does not add someone already chosen again', async () => {
      const { box } = setupSearch('/?person_ids=p1')
      await typeInto(box, 'aust')
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(screen.getByLabelText('where')).toHaveTextContent(/^\/\?person_ids=p1$/)
    })

    it('swaps one place for another and keeps the people', async () => {
      const { box } = setupSearch('/?city=Plaistow&state=NH&person_ids=p9')
      await typeInto(box, 'aust')
      fireEvent.keyDown(box, { key: 'ArrowDown' })
      fireEvent.keyDown(box, { key: 'ArrowDown' })
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(screen.getByLabelText('where')).toHaveTextContent('/?city=Austin&state=TX&person_ids=p9')
    })
  })

  it('narrows the gallery to a circle, and its chevron opens the circle', async () => {
    const { box } = setupSearch('/?city=Plaistow&state=NH')
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText('Soccer', { exact: false }))
    expect(screen.getByLabelText('where')).toHaveTextContent('/?city=Plaistow&state=NH&circle_id=g1')
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Open Austin Soccer’s page' }))
    expect(screen.getByLabelText('where')).toHaveTextContent('/circles/g1')
  })

  it('narrows to a tagged spot in place of the town', async () => {
    const { box } = setupSearch('/?city=Sandown&state=NH')
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText('Sandown house'))
    expect(screen.getByLabelText('where')).toHaveTextContent('/?spot=Sandown+house')
  })

  it('narrows to a named place in place of a tag or town', async () => {
    const { box } = setupSearch('/?spot=Sandown+house&person_ids=p9')
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText('Didi’s house'))
    expect(screen.getByLabelText('where')).toHaveTextContent('/?person_ids=p9&place=pl1')
  })

  it('starts fresh when picked from anywhere but the gallery', async () => {
    const { box } = setupSearch('/albums?state=NH')
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByLabelText('where')).toHaveTextContent(/^\/\?person_ids=p1$/)
  })

  it('walks down with the arrow keys and opens a town in the gallery', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByLabelText('where')).toHaveTextContent('/?city=Austin&state=TX')
  })

  it('opens a clicked match', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText('— April 2013', { exact: false }))
    expect(screen.getByLabelText('where')).toHaveTextContent('/albums/a1')
  })

  it('asks for more of one kind on See all, and shows only that kind', async () => {
    const { fetch, box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText(/See all 9/))
    await act(async () => { vi.advanceTimersByTime(200) })
    expect(fetch.mock.calls.at(-1)[0]).toBe('/api/lookup?q=aust&per=20')
    expect(screen.queryByText('People')).toBeNull()
    expect(screen.getByText('Albums')).toBeInTheDocument()
  })

  it('closes on Escape and when the field loses focus', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    fireEvent.focus(box)
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.blur(box)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('clears the field from the ✕', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Clear' }))
    expect(box).toHaveValue('')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('opens advanced search with the words carried over, and closes it', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.mouseDown(screen.getByText('Advanced search'))
    expect(screen.getByRole('dialog', { name: 'Advanced search' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('e.g. “Ellis Island”')).toHaveValue('aust')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('stays quiet when the api fails', async () => {
    const { box } = setupSearch()
    global.fetch = vi.fn(async () => ({ ok: false }))
    await typeInto(box, 'aust')
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
