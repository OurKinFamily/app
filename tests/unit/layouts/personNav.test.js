import { describe, expect, it } from 'vitest'
import { personSections } from '../../../src/layouts/personNav'

const labels = (me, id = 'p1') => personSections(id, me).map(s => s.label)
const signedIn = (...flags) => ({ person: { id: 'me' }, entitlements: Object.fromEntries(flags.map(f => [f, 'all'])) })

describe('personSections', () => {
  it('calls the overview Gallery, at its old address', () => {
    expect(personSections('p1', null)[0]).toMatchObject({ label: 'Gallery', to: '/people/p1/overview' })
  })

  it('leaves out what the viewer may not see', () => {
    expect(labels(signedIn())).toEqual(['Gallery', 'Biography', 'Circles', 'Timeline', 'Ancestry'])
  })

  it('needs both flags for travel', () => {
    expect(labels(signedIn('CAN_VIEW_MAP'))).not.toContain('Travel')
    expect(labels(signedIn('CAN_VIEW_MAP', 'CAN_VIEW_TRAVEL'))).toContain('Travel')
  })

  it('always shows your own favorites', () => {
    expect(labels(signedIn(), 'me')).toContain('Favorites')
    expect(labels(signedIn())).not.toContain('Favorites')
  })
})
