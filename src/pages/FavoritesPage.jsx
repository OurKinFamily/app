import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { GalleryPage } from './GalleryPage'
import { FavoritesHero } from '../ui/FavoritesHero'
import { Avatar } from '../ui/Avatar'
import { mediaUrl } from '../lib/media'
import { C } from '../ui/tokens'

/**
 * Favorites — the gallery with one more filter.
 *
 * Not a separate implementation: the same timeline, the same scrubber, the
 * same tiles and lightbox, differing only in the query string every fetch
 * carries. The filter is applied by the API's shared filter builder, so the
 * counts driving the layout cannot disagree with the items that arrive.
 *
 * No confidence filter. The gallery hides badly-dated photographs because
 * there are thousands of them; here somebody has deliberately picked out
 * eleven, and hiding one for a shaky timestamp would be perverse.
 *
 * No undated section either — that belongs to the whole archive, and a
 * favourite with no date simply sits in the timeline with the rest.
 *
 * "Favorited by others" (issue #138): chips for everyone whose favorites you
 * may browse (CAN_VIEW_OTHERS_FAVORITES, people in your scope) — each at its
 * own address, /favorites/by/<person>, so opening a photo keeps the view.
 * They sit just under the hero (ui/FavoritesHero).
 */
export function FavoritesPage() {
  const { personId } = useParams()
  const [others, setOthers] = useState([])

  useEffect(() => {
    let live = true
    fetch('/api/me/favoriters')
      .then(r => (r.ok ? r.json() : []))
      .then(d => { if (live) setOthers(Array.isArray(d) ? d : []) })
      .catch(() => {})
    return () => { live = false }
  }, [])

  const whose = (personId && others.find(o => o.id === personId)) || null
  // The chips sit under the hero, not in it (Stephen, 2026-11-30).
  const hero = (
    <>
      <FavoritesHero personId={personId || null} whose={whose} />
      {others.length > 0 && (
        <div role="group" aria-label="Whose favorites" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          <Chip to="/favorites" end>Yours</Chip>
          {others.map(o => (
            <Chip key={o.id} to={`/favorites/by/${o.id}`}>
              <Avatar name={o.name} src={o.avatar ? mediaUrl(o.avatar) : null} size={20} />
              {o.name}
              <span style={{ color: C.muted, fontWeight: 400 }}>{o.count}</span>
            </Chip>
          ))}
        </div>
      )}
    </>
  )
  return (
    <div>
      {personId ? (
        <GalleryPage
          key={personId}
          title={whose ? `${whose.name}'s favorites` : 'Favorites'}
          hero={hero}
          params={`favorites_of=${encodeURIComponent(personId)}&min_confidence=all`}
          basePath={`/favorites/by/${personId}`}
          showUndated={false}
          emptyMessage="Nothing here you can see."
        />
      ) : (
        <GalleryPage
          title="Favorites"
          hero={hero}
          params="favorites=true&min_confidence=all"
          basePath="/favorites"
          showUndated={false}
          emptyMessage="No favorites yet. Tap the heart on a photograph to keep it here."
        />
      )}
    </div>
  )
}

function Chip({ to, end, children }) {
  return (
    <NavLink to={to} end={end} style={({ isActive }) => ({
      display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px 0 8px',
      borderRadius: 15, textDecoration: 'none', fontSize: 12.5, fontWeight: 500,
      border: `1px solid ${isActive ? C.activeText : C.border}`,
      background: isActive ? C.activeBg : C.bg, color: isActive ? C.activeText : C.text,
    })}>
      {children}
    </NavLink>
  )
}
