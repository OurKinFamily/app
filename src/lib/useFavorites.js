import { useState, useEffect, useCallback } from 'react'
import { useCan } from '../contexts/MeContext'

// API-backed per-user favorites. Identity comes from the Cloudflare Access
// header on the backend (`/api/me/favorites`). The hook keeps a shared
// module-level Set of paths so multiple components stay in sync, and a
// component-level mirror for re-renders.

const LEGACY_KEY = 'gallery-favs'  // localStorage key from the old hook

let cache          = null    // Set | null (null = not yet loaded)
let inflight       = null
const subs         = new Set()

function notify() {
  for (const fn of subs) fn(new Set(cache))
}

async function loadFavorites() {
  if (inflight) return inflight
  inflight = (async () => {
    const res = await fetch('/api/me/favorites/paths')
    const paths = res.ok ? await res.json() : []
    cache = new Set(paths)
    // One-shot migration of legacy localStorage favorites.
    try {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]')
      for (const p of legacy) {
        if (!cache.has(p)) {
          await fetch(`/api/me/favorites?path=${encodeURIComponent(p)}`, { method: 'PUT' })
          cache.add(p)
        }
      }
      if (legacy.length) localStorage.removeItem(LEGACY_KEY)
    } catch { /* ignore migration failures */ }
    inflight = null
    notify()
    return cache
  })()
  return inflight
}

export function useFavorites() {
  const [favs, setFavs] = useState(() => cache ? new Set(cache) : new Set())

  useEffect(() => {
    subs.add(setFavs)
    cache = null
    loadFavorites()
    return () => { subs.delete(setFavs) }
  }, [])

  const toggle = useCallback(async it => {
    const path = typeof it === 'string' ? it : it?.path
    if (!path) return
    if (!cache) cache = new Set()
    const had = cache.has(path)
    if (had) cache.delete(path)
    else cache.add(path)
    notify()
    try {
      await fetch(`/api/me/favorites?path=${encodeURIComponent(path)}`, {
        method: had ? 'DELETE' : 'PUT',
      })
    } catch {
      if (had) cache.add(path)
      else cache.delete(path)
      notify()
    }
  }, [])

  // No CAN_FAVORITE, no toggle — and every heart in the app (tiles, the
  // lightbox, the map) is drawn only when it's handed one, so they all go.
  // The ones already marked still show on the Favorites page.
  const canFavorite = useCan('CAN_FAVORITE')
  return { favs, toggle: canFavorite ? toggle : null }
}
