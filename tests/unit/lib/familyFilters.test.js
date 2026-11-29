import { describe, expect, it } from 'vitest'
import { DEFAULT_FAMILY, FAMILY_FILTERS } from '../../../src/lib/familyFilters'

describe('family filters', () => {
  it('opens on extended family, and offers it', () => {
    expect(DEFAULT_FAMILY).toBe('extended')
    expect(FAMILY_FILTERS.map(f => f[0])).toContain(DEFAULT_FAMILY)
  })

  it('goes from closest to everyone, each with a label and a hint', () => {
    expect(FAMILY_FILTERS.map(f => f[0])).toEqual(['immediate', 'extended', 'marriage1', 'marriage', 'all'])
    for (const [, label, hint] of FAMILY_FILTERS) {
      expect(label).toBeTruthy()
      expect(hint).toBeTruthy()
    }
  })
})
