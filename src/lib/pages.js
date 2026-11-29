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
