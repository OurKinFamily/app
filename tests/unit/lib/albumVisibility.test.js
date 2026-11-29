import { describe, it, expect } from 'vitest'
import { VISIBILITIES, visibilityLabel, visibilityOf } from '../../../src/lib/albumVisibility'

describe('albumVisibility', () => {
  it.each([
    [{ visibility: 'shared' }, 'shared'],
    [{ visibility: 'public', is_private: true }, 'public'],   // visibility wins
    [{ is_private: true }, 'private'],                         // an album from before
    [{ is_private: false }, 'public'],
    [null, 'private'],
  ])('%j is %s', (album, v) => expect(visibilityOf(album)).toBe(v))

  it('has words for each', () => {
    expect(VISIBILITIES.map(v => v.value)).toEqual(['private', 'shared', 'public'])
    expect(visibilityLabel({ visibility: 'shared' })).toBe('Shared')
  })
})
