import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { SearchMenu } from './SearchMenu'
import { AdvancedSearchDialog } from './AdvancedSearchDialog'
import { C } from './tokens'
import { flatRows, lookup, lookupHref } from '../lib/lookup'
import { NO_FILTERS, fromQuery, toQuery } from './galleryFilters'

/**
 * The search field in the header, and the menu that drops out of it.
 *
 * Asks after a short pause rather than on every key, and drops an answer that
 * arrives for words no longer in the box. "See all" asks again for more of
 * everything and shows just that kind; typing goes back to all of them.
 *
 * The menu is drawn at the top of the page (a portal on <body>), not inside
 * the header: the header is its own stacking layer, and the map's panes sat
 * on top of anything inside it. Out here it is the highest thing on any page.
 */

const PAUSE_MS = 150
const MORE = 20
const ON_TOP = 3000   // above the map (≤1050), drawers and dialogs (1400)

export function HeaderSearch() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const input = useRef(null)
  const pill = useRef(null)
  const [at, setAt] = useState(null)           // where the pill is, for the menu
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState(null)   // { q, groups } for the words in the box
  const [only, setOnly] = useState(null)       // a kind, after "See all"
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [advanced, setAdvanced] = useState(false)

  const measure = () => {
    const r = pill.current?.getBoundingClientRect()
    if (r) setAt({ top: r.bottom, left: r.left, width: r.width })
  }
  useEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const q = query.trim()
  useEffect(() => {
    if (q.length < 2) return undefined
    const ctl = new AbortController()
    const t = setTimeout(() => {
      lookup(q, { per: only ? MORE : 4, signal: ctl.signal })
        .then(setAnswer)
        .catch(() => {})
    }, PAUSE_MS)
    return () => { clearTimeout(t); ctl.abort() }
  }, [q, only])

  const fresh = answer && answer.q === q ? answer.groups : null
  const groups = (fresh ?? []).filter(g => !only || g.key === only)
  const rows = flatRows(groups)
  const showing = open && q.length >= 2 && fresh !== null

  const type = v => { setQuery(v); setOnly(null); setActive(-1); setOpen(true); measure() }

  const close = () => { setOpen(false); setQuery(''); input.current?.blur() }

  // A person, a place or a circle narrows the gallery. Already on the
  // gallery, it adds to what is there: people pile up (photos with all of
  // them), a place replaces the place, a circle the circle. Albums and
  // scrapbooks open their own pages.
  const go = (kind, item) => {
    close()
    if (!['people', 'places', 'groups'].includes(kind)) {
      const to = lookupHref(kind, item)
      if (to) navigate(to)
      return
    }
    const now = pathname === '/' ? fromQuery(search) : { ...NO_FILTERS }
    // A place is a town, a state, a tagged spot or a named place: whichever,
    // it replaces the place before it.
    const next = kind === 'places'
      ? { ...now, city: item.city || '', state: item.state || '',
          spot: item.spot ? item.title : '', place: item.place_id || '' }
      : kind === 'groups'
        ? { ...now, circle: item.id }
        : { ...now, people: now.people.includes(item.id) ? now.people : [...now.people, item.id] }
    navigate(`/?${toQuery(next)}`)
  }

  const openPage = (kind, item) => { close(); navigate(lookupHref(kind, item)) }

  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, rows.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)) }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
    else if (e.key === 'Enter' && rows[Math.max(active, 0)]) go(...rows[Math.max(active, 0)])
  }

  return (
    <div style={{ position: 'relative', flex: 1, maxWidth: 720, marginLeft: 24 }}>
      <div ref={pill} style={{
        display: 'flex', alignItems: 'center', gap: 12, height: 48, padding: '0 20px',
        background: showing ? C.bg : C.surface,
        borderRadius: showing ? '24px 24px 0 0' : 24,
        boxShadow: showing ? '0 2px 8px rgba(32,33,36,.18)' : 'none',
      }}>
        <Search size={20} color={C.muted} />
        <input
          ref={input}
          value={query}
          onChange={e => type(e.target.value)}
          onFocus={() => { setOpen(true); measure() }}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          placeholder="Rummage through the attic…"
          aria-label="Search your archive"
          aria-expanded={showing}
          role="combobox"
          style={{ flex: 1, border: 0, outline: 0, background: 'transparent', fontSize: 16, color: C.text }}
        />
        {query && (
          <button type="button" aria-label="Clear" onMouseDown={e => { e.preventDefault(); type('') }} style={{
            display: 'grid', placeItems: 'center', width: 32, height: 32, border: 0,
            borderRadius: '50%', background: 'transparent', color: C.muted, cursor: 'pointer',
          }}><X size={18} /></button>
        )}
      </div>
      {showing && at && createPortal(
        <div style={{ position: 'fixed', top: at.top, left: at.left, width: at.width, zIndex: ON_TOP }}>
          <SearchMenu
            query={q} groups={groups} active={active} onActive={setActive}
            onPick={go}
            onOpenPage={openPage}
            onSeeAll={kind => { setOnly(kind); setActive(-1) }}
            onAdvanced={() => { setOpen(false); setAdvanced(true) }}
          />
        </div>,
        document.body,
      )}
      {advanced && <AdvancedSearchDialog query={q} onClose={() => setAdvanced(false)} />}
    </div>
  )
}
