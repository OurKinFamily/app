import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { PhotoMap } from '../ui/PhotoMap'
import { C } from '../ui/tokens'
import { FamilyFilter } from '../ui/FamilyFilter'
import { DEFAULT_FAMILY } from '../lib/familyFilters'
import { mapFocus } from '../lib/lookup'

const KEEP = 'v2-places-family'

/**
 * Places — the archive as a map.
 *
 * A straight port of the v1 page onto the light skin. The map is the content,
 * so the heading stays out of its way and the map takes what is left of the
 * window.
 */
export function PlacesPage() {
  const [points, setPoints] = useState([])
  const [loading, setLoading] = useState(true)
  // A town picked in the header search opens the map on it (?lat&lng&z).
  // Leaflet only reads its centre once, so a new town remounts the map.
  const { search } = useLocation()
  const focus = mapFocus(search)
  // Family chips, like Scrapbooks and Biographies; remembered in this browser.
  const [family, setFamily] = useState(() => {
    try { return localStorage.getItem(KEEP) || DEFAULT_FAMILY } catch { return DEFAULT_FAMILY }
  })

  useEffect(() => {
    try { localStorage.setItem(KEEP, family) } catch { /* not important */ }
    let alive = true
    fetch(`/api/places/points?family=${family}`)
      .then(r => (r.ok ? r.json() : { points: [] }))
      .then(d => { if (alive) setPoints(d.points || []) })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [family])

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 12px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>Places</h1>
        {points.length > 0 && (
          <span style={{ fontSize: 13, color: C.muted }}>
            {points.length.toLocaleString()}
          </span>
        )}
      </div>
      <div style={{ marginBottom: 12 }}><FamilyFilter value={family} onChange={f => { setLoading(true); setFamily(f) }} /></div>

      <PhotoMap
        key={search}
        focus={focus}
        points={points}
        loading={loading}
        height="calc(100vh - 150px)"
        badge={points.length ? 'Zoom in to explore' : null}
      />
    </div>
  )
}
