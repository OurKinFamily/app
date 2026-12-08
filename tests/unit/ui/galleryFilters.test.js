import { describe, it, expect } from 'vitest'
import { NO_FILTERS, activeCount, fromQuery, toQuery } from '../../../src/ui/galleryFilters'

describe('fromQuery', () => {
  it('reads nothing as everything off', () => {
    expect(fromQuery('')).toEqual(NO_FILTERS)
  })

  it.each([
    { ...NO_FILTERS, state: 'TX' },
    { ...NO_FILTERS, city: 'Austin', state: 'TX', mediaType: 'video' },
    { ...NO_FILTERS, confidence: 'medium' },
    { ...NO_FILTERS, confidence: 'low', confidenceExact: true },
    { ...NO_FILTERS, gps: 'none', faces: 'unassigned', camera: 'iPhone X', hidden: 'only' },
    { ...NO_FILTERS, hidden: 'show' },
    { ...NO_FILTERS, city: 'Plaistow', state: 'NH', people: ['p1', 'p2'] },
    { ...NO_FILTERS, spot: 'Sandown house', circle: 'g1' },
    { ...NO_FILTERS, place: 'pl1', people: ['p1'] },
  ])('gives back what toQuery wrote: %j', f => {
    expect(fromQuery(toQuery(f))).toEqual(f)
  })

  it('reads a value it does not know as off', () => {
    expect(fromQuery('?media_type=hologram&gps=maybe&min_confidence=total'))
      .toEqual(NO_FILTERS)
  })
})

describe('activeCount', () => {
  it('counts a town and its state as one place', () => {
    expect(activeCount({ ...NO_FILTERS, city: 'Austin', state: 'TX' })).toBe(1)
    expect(activeCount({ ...NO_FILTERS, state: 'TX' })).toBe(1)
  })

  it('counts chosen people as one filter, and none as none', () => {
    expect(activeCount({ ...NO_FILTERS, people: ['p1', 'p2'] })).toBe(1)
    expect(activeCount({ ...NO_FILTERS, people: [] })).toBe(0)
  })
})
