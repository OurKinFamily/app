/**
 * Pages are entitlements: one CAN_OPEN_* flag per sidebar entry.
 *
 * The flag is made from the sidebar label exactly the way the api's
 * catalogue made it (db/maria/users/005_seed_entitlements.sql), so a new
 * sidebar entry has a flag waiting the moment it's synced in.
 *
 * Sub-pages follow the sidebar page they live under: /people/abc/timeline is
 * governed by People, /admin/users/123 by Users. The gallery owns "/" exactly,
 * plus its photo deep links under /photo/.
 */
export function pageFlag(label) {
  return 'CAN_OPEN_' + label.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

/** The sidebar item that governs this path, or null if no page flag applies. */
export function pageFor(pathname, nav) {
  let best = null
  for (const group of nav) {
    for (const item of group.items) {
      const hit = item.to === '/'
        ? pathname === '/' || pathname.startsWith('/photo/')
        : pathname === item.to || pathname.startsWith(`${item.to}/`)
      if (hit && (!best || item.to.length > best.to.length)) best = item
    }
  }
  return best
}

/** The sidebar, cut down to the pages these entitlements open. Empty groups drop out. */
export function visiblePages(nav, entitlements) {
  return nav
    .map(group => ({ ...group, items: group.items.filter(item => pageFlag(item.label) in entitlements) }))
    .filter(group => group.items.length > 0)
}

/**
 * Every flag this path needs — its sidebar page's, and then some:
 *   a person's page (/people/<id>…) is about the person, so it needs
 *     CAN_VIEW_PEOPLE rather than the People list's page flag — people are
 *     reached from everywhere, not just that list;
 *   the Family tree and Biographies pages are people too: page flag + CAN_VIEW_PEOPLE.
 * An empty list means no flag governs the path.
 */
const PEOPLE_TOO = new Set(['/family', '/biographies'])

export function flagsFor(pathname, nav) {
  if (/^\/people\/[^/]+/.test(pathname)) return ['CAN_VIEW_PEOPLE']
  const page = pageFor(pathname, nav)
  if (!page) return []
  return PEOPLE_TOO.has(page.to) ? [pageFlag(page.label), 'CAN_VIEW_PEOPLE'] : [pageFlag(page.label)]
}
