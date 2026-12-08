/**
 * The header search: ask the api for matches by kind, and where each one goes.
 *
 * GET /lookup answers { q, groups: [{ key, total, items }] }. A kind the asker
 * may not open is simply missing, so nothing here checks permissions.
 */

export async function lookup(q, { per = 4, signal } = {}) {
  const res = await fetch(`/api/lookup?q=${encodeURIComponent(q)}&per=${per}`, { signal })
  if (!res.ok) throw new Error('Search failed')
  return res.json()
}

// A town opens the map close enough to see its streets' worth of pins.
const TOWN_ZOOM = 12

export function lookupHref(kind, item) {
  switch (kind) {
    case 'people': return `/people/${item.id}`
    case 'albums': return `/albums/${item.id}`
    case 'scrapbooks': return `/people/${item.owner}/scrapbook/${item.id}`
    case 'groups': return `/circles/${item.id}`
    case 'places':
      return item.lat == null ? '/places' : `/places?lat=${item.lat}&lng=${item.lng}&z=${TOWN_ZOOM}`
    default: return null
  }
}

/** Every row in the one straight-down order the arrow keys walk. */
export function flatRows(groups) {
  return groups.flatMap(g => g.items.map(item => [g.key, item]))
}

/** The map's opening view from /places?lat=…&lng=…&z=…, or null for the default. */
export function mapFocus(search) {
  const p = new URLSearchParams(search)
  const lat = Number.parseFloat(p.get('lat'))
  const lng = Number.parseFloat(p.get('lng'))
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const z = Number.parseInt(p.get('z'), 10)
  return { center: [lat, lng], zoom: Number.isFinite(z) ? z : TOWN_ZOOM }
}
