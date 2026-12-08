import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { SearchMenu } from './SearchMenu'
import { AdvancedSearchDialog } from './AdvancedSearchDialog'
import { C } from './tokens'
import { flatRows, lookup, lookupHref } from '../lib/lookup'

/**
 * The search field in the header, and the menu that drops out of it.
 *
 * Asks after a short pause rather than on every key, and drops an answer that
 * arrives for words no longer in the box. "See all" asks again for more of
 * everything and shows just that kind; typing goes back to all of them.
 */

const PAUSE_MS = 150
const MORE = 20

export function HeaderSearch() {
  const navigate = useNavigate()
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState(null)   // { q, groups } for the words in the box
  const [only, setOnly] = useState(null)       // a kind, after "See all"
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [advanced, setAdvanced] = useState(false)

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

  const type = v => { setQuery(v); setOnly(null); setActive(-1); setOpen(true) }

  const go = (kind, item) => {
    const to = lookupHref(kind, item)
    setOpen(false)
    setQuery('')
    input.current?.blur()
    if (to) navigate(to)
  }

  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, rows.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)) }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
    else if (e.key === 'Enter' && rows[Math.max(active, 0)]) go(...rows[Math.max(active, 0)])
  }

  return (
    <div style={{ position: 'relative', flex: 1, maxWidth: 720, marginLeft: 24 }}>
      <div style={{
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
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          placeholder="Search your archive"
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
      {showing && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 48, zIndex: 1300 }}>
          <SearchMenu
            query={q} groups={groups} active={active} onActive={setActive}
            onPick={go}
            onSeeAll={kind => { setOnly(kind); setActive(-1) }}
            onAdvanced={() => { setOpen(false); setAdvanced(true) }}
          />
        </div>
      )}
      {advanced && <AdvancedSearchDialog query={q} onClose={() => setAdvanced(false)} />}
    </div>
  )
}
