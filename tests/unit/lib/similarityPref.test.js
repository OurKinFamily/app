import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  SIMILARITY_KEY, DEFAULT_SIMILARITY, readSimilarity, writeSimilarity,
} from '../../../src/lib/similarityPref'

/**
 * The "at least N% alike" threshold on Find more. It drives a sweep over tens
 * of thousands of faces, so a bad stored value is not a cosmetic problem —
 * 0 would ask for the entire archive.
 */
describe('readSimilarity', () => {
  beforeEach(() => { localStorage.clear() })

  it('is 50% when nothing has been chosen yet', () => {
    expect(readSimilarity()).toBe(DEFAULT_SIMILARITY)
  })

  it('gives back what was last chosen', () => {
    writeSimilarity(0.675)
    expect(readSimilarity()).toBe(0.675)
  })

  describe('a stored value it cannot trust', () => {
    it.each([
      ['not a number', 'banana'],
      ['empty', ''],
      ['zero — would return the whole archive', '0'],
      ['negative', '-0.4'],
      ['above one', '1.5'],
    ])('falls back to the default: %s', (_label, stored) => {
      localStorage.setItem(SIMILARITY_KEY, stored)
      expect(readSimilarity()).toBe(DEFAULT_SIMILARITY)
    })

    it('accepts the top of the range', () => {
      localStorage.setItem(SIMILARITY_KEY, '1')
      expect(readSimilarity()).toBe(1)
    })
  })

  describe('when storage is unavailable', () => {
    const real = Object.getOwnPropertyDescriptor(window, 'localStorage')
    afterEach(() => { if (real) Object.defineProperty(window, 'localStorage', real) })

    it('still answers, rather than taking the page down', () => {
      // A private window throws on access, not on read.
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('denied') },
      })
      expect(readSimilarity()).toBe(DEFAULT_SIMILARITY)
    })

    it('swallows a failed write', () => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('denied') },
      })
      expect(() => writeSimilarity(0.6)).not.toThrow()
    })
  })
})

describe('writeSimilarity', () => {
  beforeEach(() => { localStorage.clear() })

  it('stores under a key the rest of the app will not collide with', () => {
    writeSimilarity(0.8)
    expect(localStorage.getItem(SIMILARITY_KEY)).toBe('0.8')
  })

  it('round-trips every step the control offers', () => {
    for (const v of [0.30, 0.425, 0.5, 0.575, 0.9]) {
      writeSimilarity(v)
      expect(readSimilarity()).toBe(v)
    }
  })
})
