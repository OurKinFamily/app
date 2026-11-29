import { describe, it, expect } from 'vitest'
import { pageFlag, pageFor, visiblePages } from '../../../src/lib/pages'

const NAV = [
  { items: [{ to: '/', label: 'Gallery' }, { to: '/albums', label: 'Albums' }] },
  { heading: 'People & places', items: [{ to: '/people', label: 'People' }, { to: '/family', label: 'Family tree' }] },
  { heading: 'Admin', items: [{ to: '/admin/users', label: 'Users' }, { to: '/admin/roles', label: 'Roles' }] },
]

describe('pageFlag', () => {
  it.each([
    ['Gallery', 'CAN_OPEN_GALLERY'],
    ['Family tree', 'CAN_OPEN_FAMILY_TREE'],
    ['Archive report', 'CAN_OPEN_ARCHIVE_REPORT'],
    [' Odd -- label! ', 'CAN_OPEN_ODD_LABEL'],
  ])('turns %p into %p, the way the catalogue does', (label, flag) => {
    expect(pageFlag(label)).toBe(flag)
  })
})

describe('pageFor', () => {
  it.each([
    ['/', 'Gallery'],
    ['/photo/archive/2020/01/x.jpg', 'Gallery'],
    ['/albums', 'Albums'],
    ['/albums/123/photo/a.jpg', 'Albums'],
    ['/people/abc/timeline', 'People'],
    ['/admin/users/u1/permissions', 'Users'],
  ])('governs %s by %s', (path, label) => {
    expect(pageFor(path, NAV).label).toBe(label)
  })

  it.each(['/search', '/auth/login', '/peoplex', '/admin'])('leaves %s ungoverned', path => {
    expect(pageFor(path, NAV)).toBeNull()
  })

  it('prefers the longest match', () => {
    const nav = [{ items: [{ to: '/admin', label: 'Admin' }, { to: '/admin/users', label: 'Users' }] }]
    expect(pageFor('/admin/users/1', nav).label).toBe('Users')
    expect(pageFor('/admin/other', nav).label).toBe('Admin')
  })
})

describe('visiblePages', () => {
  it('keeps only the pages these entitlements open, and drops empty groups', () => {
    const out = visiblePages(NAV, { CAN_OPEN_ALBUMS: null, CAN_OPEN_PEOPLE: null })
    expect(out.map(g => g.items.map(i => i.label))).toEqual([['Albums'], ['People']])
  })

  it('shows nothing to someone with no page flags', () => {
    expect(visiblePages(NAV, {})).toEqual([])
  })
})
