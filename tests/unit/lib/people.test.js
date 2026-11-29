import { describe, it, expect } from 'vitest'
import { displayName, otherName } from '../../../src/lib/people'

// Stephen, 2026-11-29 (#128): full name always; the nickname beside it only
// when it adds something.
describe('displayName', () => {
  it('is the full name, even when there is a nickname', () => {
    expect(displayName({ name: 'Francis Kohanski', known_as: 'Bud' })).toBe('Francis Kohanski')
  })
  it('falls back to the nickname only when there is no name at all', () => {
    expect(displayName({ known_as: 'Bud' })).toBe('Bud')
  })
})

describe('otherName (the nickname, when it adds something)', () => {
  it('gives a nickname that is not just their first name', () => {
    expect(otherName({ name: 'Francis Kohanski', known_as: 'Bud' })).toBe('Bud')
  })
  it('skips a nickname that is only their first name', () => {
    expect(otherName({ name: 'Stephen E. Young', known_as: 'Stephen' })).toBe(null)
  })
  it('skips one that is the full name, blank or missing', () => {
    expect(otherName({ name: 'Stephen', known_as: 'Stephen' })).toBe(null)
    expect(otherName({ name: 'Stephen', known_as: '  ' })).toBe(null)
    expect(otherName({ name: 'Stephen' })).toBe(null)
    expect(otherName({ known_as: 'Bud' })).toBe('Bud')
  })
})
