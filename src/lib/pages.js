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

/** A sidebar item's flag: its own `flag` when renamed (so the label can
 *  change without minting a new, ungranted flag), else from its label. */
export function itemFlag(item) {
  return item.flag || pageFlag(item.label)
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
    .map(group => ({ ...group, items: group.items.filter(item => itemFlag(item) in entitlements) }))
    .filter(group => group.items.length > 0)
}

/**
 * Every flag this path needs — its sidebar page's, and then some:
 *   a person's page (/people/<id>…) is about the person, so it needs
 *     CAN_VIEW_PEOPLE rather than the People list's page flag — people are
 *     reached from everywhere, not just that list;
 *   pages showing a kind of thing need its "see" flag too (ALSO_NEEDS): Family
 *   tree and Biographies + CAN_VIEW_PEOPLE, Albums + CAN_VIEW_ALBUMS,
 *   Scrapbook + CAN_VIEW_COLLECTIONS.
 * An empty list means no flag governs the path.
 */
// Pages that show a kind of thing need that thing's "see" flag as well.
const ALSO_NEEDS = {
  '/family': 'CAN_VIEW_PEOPLE',
  '/biographies': 'CAN_VIEW_PEOPLE',
  '/albums': 'CAN_VIEW_ALBUMS',
  '/scrapbook': 'CAN_VIEW_COLLECTIONS',
  '/circles': 'CAN_VIEW_CIRCLES',
}

export function flagsFor(pathname, nav) {
  if (/^\/people\/[^/]+/.test(pathname)) return ['CAN_VIEW_PEOPLE']
  const page = pageFor(pathname, nav)
  if (!page) return []
  return ALSO_NEEDS[page.to] ? [itemFlag(page), ALSO_NEEDS[page.to]] : [itemFlag(page)]
}
