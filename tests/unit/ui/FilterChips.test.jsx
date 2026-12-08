import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FilterChips } from '../../../src/ui/FilterChips'
import { NO_FILTERS } from '../../../src/ui/galleryFilters'

function setupChips(filters, person = { id: 'p1', name: 'Stephen E. Young', avatar: 'faces/s.jpg' }) {
  global.fetch = vi.fn(async () => ({ ok: true, json: async () => person }))
  const onChange = vi.fn()
  const { container } = render(<FilterChips filters={{ ...NO_FILTERS, ...filters }} onChange={onChange} />)
  return { onChange, container }
}

describe('FilterChips', () => {
  afterEach(() => { delete global.fetch })

  it('draws nothing when the gallery is not narrowed', () => {
    const { container } = setupChips({})
    expect(container).toBeEmptyDOMElement()
  })

  it('names a person by looking them up', async () => {
    setupChips({ people: ['p1'] })
    expect(await screen.findByText('Stephen E. Young')).toBeInTheDocument()
    expect(global.fetch.mock.calls[0][0]).toBe('/api/people/p1')
  })

  it('takes away only the one cleared', async () => {
    const { onChange } = setupChips({ city: 'Plaistow', state: 'NH', people: ['p1', 'p2'] })
    fireEvent.click(await screen.findAllByRole('button', { name: 'Stop showing only Stephen E. Young' }).then(b => b[0]))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ city: 'Plaistow', people: ['p2'] }))
  })

  it('clears the place and keeps the people', () => {
    const { onChange } = setupChips({ city: 'Plaistow', state: 'NH', people: ['p1'] })
    fireEvent.click(screen.getByRole('button', { name: 'Stop showing only Plaistow, NH' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ city: '', state: '', people: ['p1'] }))
  })
})
