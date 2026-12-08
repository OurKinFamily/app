import { describe, it, expect } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { placeLabel, placeHref, usePlaceFromUrl } from '../../../src/lib/placeFilter'

describe('placeLabel', () => {
  it.each([
    [{ city: 'Austin', state: 'TX' }, 'Austin, TX'],
    [{ city: 'Austin', state: '' }, 'Austin'],
    [{ city: '', state: 'TX' }, 'Texas'],
    [{ city: '', state: 'ZZ' }, 'ZZ'],
    [{ city: '', state: '' }, ''],
    [{}, ''],
  ])('names %j as %j', (place, label) => {
    expect(placeLabel(place)).toBe(label)
  })
})

describe('placeHref', () => {
  it('opens the gallery narrowed to a town', () => {
    expect(placeHref({ city: 'Salem', state: 'NH' })).toBe('/?city=Salem&state=NH')
  })

  it('opens the gallery narrowed to a whole state', () => {
    expect(placeHref({ city: null, state: 'TX' })).toBe('/?state=TX')
  })
})

function Harness() {
  const [filters, setFilters] = useState({ city: '', state: '' })
  usePlaceFromUrl(setFilters)
  const { search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="filters">{`${filters.city}|${filters.state}`}</output>
      <output aria-label="search">{search}</output>
      <button type="button" onClick={() => setFilters({ city: '', state: '' })}>clear</button>
      <button type="button" onClick={() => navigate('/?state=TX')}>pick Texas</button>
    </>
  )
}

function setupHarness(route) {
  render(<MemoryRouter initialEntries={[route]}><Harness /></MemoryRouter>)
}

describe('usePlaceFromUrl', () => {
  it('takes the town and state into the filters and out of the address', () => {
    setupHarness('/?city=Austin&state=TX')
    expect(screen.getByLabelText('filters')).toHaveTextContent('Austin|TX')
    expect(screen.getByLabelText('search')).toBeEmptyDOMElement()
  })

  it('leaves the filters alone when the address names no place', () => {
    setupHarness('/')
    expect(screen.getByLabelText('filters')).toHaveTextContent('|')
  })

  it('takes the same place again after it was cleared', () => {
    setupHarness('/?state=TX')
    fireEvent.click(screen.getByText('clear'))
    expect(screen.getByLabelText('filters')).toHaveTextContent(/^\|$/)
    fireEvent.click(screen.getByText('pick Texas'))
    expect(screen.getByLabelText('filters')).toHaveTextContent('|TX')
  })
})
