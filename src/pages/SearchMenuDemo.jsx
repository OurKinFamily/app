import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { SearchMenu } from '../ui/SearchMenu'
import { AdvancedSearchDialog } from '../ui/AdvancedSearchDialog'
import { C } from '../ui/tokens'
import { PEOPLE, PLACES, ALBUMS, SCRAPBOOKS, GROUPS } from './searchMenuFixtures'

/**
 * The search menu, driven by frozen fixtures and matched in the browser.
 *
 * The real matching will happen in the api; this is a stand-in good enough to
 * type into. A word that starts with what you typed counts, so "war" finds
 * Ward but not Edward, and a nickname counts as a word of the name.
 */

const PER_GROUP = 4
const TRY = ['Aust', 'Ward', 'Chool', 'Patty', 'Haverhill', 'Journal', 'xyzzy']
const SOURCES = { people: PEOPLE, places: PLACES, albums: ALBUMS, scrapbooks: SCRAPBOOKS, groups: GROUPS }

function matches(item, q) {
  const words = `${item.title} ${item.also ?? ''}`.toLowerCase().split(/[\s,()—·-]+/)
  return words.some(w => w.startsWith(q))
}

function search(query) {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  return Object.entries(SOURCES).map(([key, all]) => {
    const hits = all.filter(i => matches(i, q))
    return { key, items: hits.slice(0, PER_GROUP), total: hits.length }
  })
}

export function SearchMenuDemo() {
  const [query, setQuery] = useState('Aust')
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState(-1)
  const [advanced, setAdvanced] = useState(false)
  const [picked, setPicked] = useState(null)

  const groups = search(query)
  const count = groups.reduce((n, g) => n + g.items.length, 0)
  const showing = open && query.trim().length >= 2

  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, count - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)) }
    if (e.key === 'Escape') setOpen(false)
    if (e.key === 'Enter' && active >= 0) {
      const flat = groups.flatMap(g => g.items.map(item => [g.key, item]))
      setPicked(flat[active])
    }
  }

  const type = v => { setQuery(v); setActive(-1); setOpen(true) }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {TRY.map(t => (
          <button key={t} type="button" onClick={() => type(t)} style={{
            height: 30, padding: '0 12px', borderRadius: 15, cursor: 'pointer',
            border: `1px solid ${t === query ? C.activeText : C.border}`,
            background: t === query ? C.activeBg : C.bg,
            color: t === query ? C.activeText : C.muted, fontSize: 13,
          }}>{t}</button>
        ))}
      </div>

      {/* Tall enough that the open menu doesn't spill over the next section. */}
      <div style={{ position: 'relative', maxWidth: 720, height: 700 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, height: 48, padding: '0 20px',
          background: showing ? C.bg : C.surface,
          borderRadius: showing ? '24px 24px 0 0' : 24,
          boxShadow: showing ? '0 2px 8px rgba(32,33,36,.18)' : 'none',
        }}>
          <Search size={20} color={C.muted} />
          <input
            value={query}
            onChange={e => type(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={onKey}
            placeholder="Rummage through the attic…"
            aria-label="Search your archive"
            style={{ flex: 1, border: 0, outline: 0, background: 'transparent', fontSize: 16, color: C.text }}
          />
          {query && (
            <button type="button" aria-label="Clear" onClick={() => type('')} style={{
              display: 'grid', placeItems: 'center', width: 32, height: 32, border: 0,
              borderRadius: '50%', background: 'transparent', color: C.muted, cursor: 'pointer',
            }}><X size={18} /></button>
          )}
        </div>
        {showing && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 48, zIndex: 5 }}>
            <SearchMenu
              query={query} groups={groups} active={active} onActive={setActive}
              onPick={(kind, item) => setPicked([kind, item])}
              onSeeAll={kind => setPicked([kind, { title: `See all ${kind}` }])}
              onAdvanced={() => setAdvanced(true)}
            />
          </div>
        )}
      </div>

      <p style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>
        {picked ? `Would open: ${picked[0]} → ${picked[1].title}` : 'Click a result or press Enter on one to see where it would go.'}
      </p>

      {advanced && <AdvancedSearchDialog query={query} onClose={() => setAdvanced(false)} />}
    </div>
  )
}
