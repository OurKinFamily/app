import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { Avatar } from './Avatar'
import { HeroMosaic } from './HeroMosaic'
import { heroContent, heroShell, heroTitle } from './heroStyles'
import { mediaUrl } from '../lib/media'

/**
 * The top of the Favorites page, built like the album and person heroes:
 * the favourites themselves blurred into a wall behind the title.
 *
 * Yours, or somebody else's (`whose`, issue #138) — the same list endpoint
 * either way; the api checks CAN_VIEW_OTHERS_FAVORITES for the second, the
 * same flag that put their chip on the page.
 */

const SAMPLE = 300 // enough for an even mosaic and an honest span of years

export function FavoritesHero({ personId, whose }) {
  const [data, setData] = useState({ forId: undefined, items: [], total: null })

  useEffect(() => {
    let live = true
    // Keyed on the address, not on `whose`: their name arrives a moment later
    // (with the chips), and fetching on it would show your own list first.
    const q = `limit=${SAMPLE}${personId ? `&viewer_id=${encodeURIComponent(personId)}` : ''}`
    fetch(`/api/me/favorites?${q}`)
      .then(r => (r.ok ? r.json() : { items: [], total: 0 }))
      .then(d => { if (live) setData({ forId: personId, items: d.items || [], total: d.total ?? 0 }) })
      .catch(() => {})
    return () => { live = false }
  }, [personId])

  // Until this person's list arrives, don't show the last person's.
  const current = data.forId === personId
  const items = current ? data.items : []
  const years = items
    .map(i => Number(String(i.timestamp ?? '').slice(0, 4)))
    .filter(y => y > 1800)
  const span = years.length
    ? (Math.min(...years) === Math.max(...years)
      ? String(years[0])
      : `${Math.min(...years)} – ${Math.max(...years)}`)
    : null
  const total = current ? data.total : null

  return (
    <header style={heroShell}>
      <HeroMosaic paths={items.map(i => i.path)} />

      {/* As tall as the hero, so the words sit in its middle: with no portrait
          or figures, they'd otherwise sit at the top of a 300px wall. */}
      <div style={{ ...heroContent, minHeight: heroShell.minHeight, boxSizing: 'border-box' }}>
        {/* Somebody else's: their portrait and "Favorited by". */}
        {personId && (
          <>
            <span style={{
              display: 'grid', placeItems: 'center', width: 92, height: 92, marginBottom: 14,
              borderRadius: '50%', border: '3px solid rgba(255,255,255,.9)', overflow: 'hidden',
              boxShadow: '0 2px 14px rgba(0,0,0,.5)', background: 'rgba(255,255,255,.12)',
            }}>
              {whose && <Avatar name={whose.name} src={whose.avatar ? mediaUrl(whose.avatar) : null} size={86} />}
            </span>
            <div style={{
              fontSize: 11.5, letterSpacing: '.14em', textTransform: 'uppercase',
              opacity: 0.8, marginBottom: 6,
            }}>
              Favorited by
            </div>
          </>
        )}

        {/* Yours: a plain white heart, no frame. */}
        {!personId && (
          <Heart size={40} fill="#fff" color="#fff" aria-hidden
            style={{ marginBottom: 14, filter: 'drop-shadow(0 2px 10px rgba(0,0,0,.45))' }} />
        )}

        <h1 style={heroTitle}>{personId ? whose?.name || 'Favorites' : 'Favorites'}</h1>

        {/* The span and the count on one line: "1986 – 2026 (24)". */}
        {(span || total != null) && (
          <div style={{ fontSize: 14, opacity: 0.85, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
            {[span, total != null && `(${total.toLocaleString()})`].filter(Boolean).join(' ')}
          </div>
        )}
      </div>
    </header>
  )
}
