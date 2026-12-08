import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { HeaderSearch } from '../../../src/ui/HeaderSearch'

const ANSWER = q => ({
  q,
  groups: [
    { key: 'people', total: 1, items: [{ id: 'p1', title: 'Austen S C Ward' }] },
    { key: 'places', total: 1, items: [{ id: 'Austin, TX', title: 'Austin, TX', lat: 30.27, lng: -97.74 }] },
    { key: 'albums', total: 9, items: [{ id: 'a1', title: 'Austin, TX — April 2013' }] },
  ],
})

function Where() {
  const { pathname, search } = useLocation()
  return <output aria-label="where">{pathname + search}</output>
}

function setupSearch() {
  const fetch = vi.fn(async url => {
    const q = new URL(url, 'http://t').searchParams.get('q')
    return { ok: true, json: async () => ANSWER(q) }
  })
  global.fetch = fetch
  render(
    <MemoryRouter initialEntries={['/']}>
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

  it('opens what Enter lands on, the first match if none is chosen', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByLabelText('where')).toHaveTextContent('/people/p1')
    expect(box).toHaveValue('')
  })

  it('walks down with the arrow keys and opens a town on the map', async () => {
    const { box } = setupSearch()
    await typeInto(box, 'aust')
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByLabelText('where')).toHaveTextContent('/places?lat=30.27&lng=-97.74&z=12')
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
