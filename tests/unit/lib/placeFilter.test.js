import { describe, it, expect } from 'vitest'
import { placeLabel, placeHref } from '../../../src/lib/placeFilter'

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
