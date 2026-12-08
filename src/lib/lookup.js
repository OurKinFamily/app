/**
 * The header search: ask the api for matches by kind, and where each one goes.
 *
 * GET /lookup answers { q, groups: [{ key, total, items }] }. A kind the asker
 * may not open is simply missing, so nothing here checks permissions.
 */
import { placeHref } from './placeFilter'

export async function lookup(q, { per = 4, signal } = {}) {
  const res = await fetch(`/api/lookup?q=${encodeURIComponent(q)}&per=${per}`, { signal })
  if (!res.ok) throw new Error('Search failed')
  return res.json()
}

export function lookupHref(kind, item) {
  switch (kind) {
    case 'people': return `/people/${item.id}`
    case 'albums': return `/albums/${item.id}`
    case 'scrapbooks': return `/people/${item.owner}/scrapbook/${item.id}`
    case 'groups': return `/circles/${item.id}`
    case 'places': return placeHref(item)
    default: return null
  }
}

/** Every row in the one straight-down order the arrow keys walk. */
export function flatRows(groups) {
  return groups.flatMap(g => g.items.map(item => [g.key, item]))
}
