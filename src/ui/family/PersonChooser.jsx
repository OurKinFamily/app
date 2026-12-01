import { useEffect, useState } from 'react'
import { searchPeople } from '../../lib/api'
import { displayName, otherName } from '../../lib/people'
import { Choices } from '../Field'
import { C } from '../tokens'

/**
 * "Who is it?" — somebody already in the family, or somebody new.
 *
 * `value` is a person from search ({ id, name, … }), or { isNew: true, name }.
 * Search is live; picking only chooses, nothing is saved.
 */
export function PersonChooser({ value, onChange, canCreate = true, placeholder = 'Search by name…', exclude = [] }) {
  const [mode, setMode] = useState(value?.isNew ? 'create' : 'search')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])

  useEffect(() => {
    const t = setTimeout(() => {
      if (!query.trim()) { setResults([]); return }
      searchPeople(query).then(setResults).catch(() => setResults([]))
    }, query.trim() ? 200 : 0)
    return () => clearTimeout(t)
  }, [query])

  const shown = results.filter(p => !exclude.includes(p.id))

  return (
    <div>
      {canCreate && (
        <Choices
          options={[{ value: 'search', label: 'Already here' }, { value: 'create', label: 'Somebody new' }]}
          value={mode}
          onChange={m => { setMode(m); onChange(m === 'create' ? { isNew: true, name: '' } : null) }}
        />
      )}

      {mode === 'create' ? (
        <input
          autoFocus
          value={value?.name || ''}
          onChange={e => onChange({ isNew: true, name: e.target.value })}
          placeholder="Their full name"
          style={input}
        />
      ) : value && !value.isNew ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...chosen }}>
          <span style={{ flex: 1 }}>{displayName(value)}</span>
          <button type="button" onClick={() => onChange(null)} style={change}>Change</button>
        </div>
      ) : (
        <>
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder={placeholder} style={input} />
          <div style={{ maxHeight: 180, overflowY: 'auto', marginTop: 4 }}>
            {shown.map(p => (
              <button key={p.id} type="button" onClick={() => onChange(p)} style={row}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  {displayName(p)}
                  {otherName(p) && <span style={{ marginLeft: 6, fontSize: 11.5, color: C.muted }}>{otherName(p)}</span>}
                </span>
                {p.birth_date && <span style={{ fontSize: 11.5, color: C.muted }}>{p.birth_date.slice(0, 4)}</span>}
              </button>
            ))}
            {query.trim() && !shown.length && (
              <p style={{ fontSize: 12.5, color: C.muted, textAlign: 'center', padding: '10px 0', margin: 0 }}>
                Nobody by that name yet.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

const input = {
  width: '100%', boxSizing: 'border-box', height: 34, padding: '0 11px',
  border: `1px solid ${C.border}`, borderRadius: 9,
  font: 'inherit', fontSize: 13, color: C.text, background: C.bg,
}
const chosen = { height: 34, padding: '0 6px 0 11px', borderRadius: 9, background: C.activeBg, color: C.activeText, fontSize: 13 }
const change = { border: 0, background: 'transparent', color: C.activeText, fontSize: 12, cursor: 'pointer' }
const row = {
  display: 'flex', alignItems: 'baseline', gap: 8, width: '100%',
  padding: '7px 10px', borderRadius: 9, border: 0, font: 'inherit',
  fontSize: 13, textAlign: 'left', cursor: 'pointer', background: 'transparent', color: C.text,
}
