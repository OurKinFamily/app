import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, X } from 'lucide-react'
import { C } from './tokens'

/**
 * The gallery's date filter — the first chip in the row, always there.
 * Unset it reads "Date"; set, it says what it is ("Before Mar 1, 2000",
 * "1995", "1990 – 1995"). A click opens a small menu: before, after, between,
 * or a single year. Days are whole and both ends count.
 */

const MODES = [
  { key: 'year', label: 'Year' },
  { key: 'between', label: 'Between' },
  { key: 'before', label: 'Before' },
  { key: 'after', label: 'After' },
]

// A whole day the browser and the api agree on. The date box will hand over
// a six-digit year ("202612-03-01") while one is still being typed; Date
// cannot hold it and toISOString throws, so anything else counts as blank.
const real = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso || '') && !Number.isNaN(Date.parse(`${iso}T12:00:00Z`))
const shift = (iso, days) => {
  if (!real(iso)) return ''
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
// "Before Mar 1" means up to the day before; the api's ends are inclusive.
const dayBefore = iso => shift(iso, -1)
const dayAfter = iso => shift(iso, 1)

const fmt = iso => (real(iso) ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US',
  { month: 'short', day: 'numeric', year: 'numeric' }) : iso)
const yearOf = (from, to) => {
  const y = from?.slice(0, 4)
  return from === `${y}-01-01` && to === `${y}-12-31` ? y : null
}
const wholeYears = (from, to) =>
  from?.endsWith('-01-01') && to?.endsWith('-12-31') ? [from.slice(0, 4), to.slice(0, 4)] : null

function dateLabel(from, to) {
  if (!from && !to) return null
  if (!from) return `Before ${fmt(dayAfter(to))}`
  if (!to) return `After ${fmt(dayBefore(from))}`
  const y = yearOf(from, to)
  if (y) return y
  const ys = wholeYears(from, to)
  if (ys) return `${ys[0]} – ${ys[1]}`
  return `${fmt(from)} – ${fmt(to)}`
}

function modeOf(from, to) {
  if (from && !to) return 'after'
  if (to && !from) return 'before'
  if (from && to && !yearOf(from, to)) return 'between'
  return 'year'
}


function DateMenu({ from, to, onApply, onClose }) {
  const ref = useRef(null)
  const [mode, setMode] = useState(modeOf(from, to))
  const [year, setYear] = useState(yearOf(from, to) || '')
  const [a, setA] = useState(mode === 'after' ? dayBefore(from) : from || '')
  const [b, setB] = useState(mode === 'before' ? dayAfter(to) : to || '')

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    const onDown = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('mousedown', onDown)
    }
  }, [onClose])

  const result = () => {
    if (mode === 'year') return /^\d{4}$/.test(year) ? [`${year}-01-01`, `${year}-12-31`] : null
    if (mode === 'before') return real(b) ? ['', dayBefore(b)] : null
    if (mode === 'after') return real(a) ? [dayAfter(a), ''] : null
    if (!real(a) || !real(b)) return null
    return a <= b ? [a, b] : [b, a]
  }
  const ready = result()
  const apply = () => { if (ready) { onApply(...ready); onClose() } }

  const input = (value, set, label) => (
    <label style={{ display: 'grid', gap: 4, fontSize: 12, color: C.muted, flex: 1 }}>
      {label}
      <input type="date" value={value} onChange={e => set(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') apply() }}
        style={{ height: 34, padding: '0 8px', border: `1px solid ${C.border}`, borderRadius: 8,
          font: 'inherit', fontSize: 13.5, color: C.text, background: C.bg }} />
    </label>
  )

  return (
    <div ref={ref} role="dialog" aria-label="Filter by date" style={{
      position: 'absolute', top: '100%', left: 0, marginTop: 6, zIndex: 1300,
      width: 300, padding: 12, borderRadius: 12, background: C.bg, color: C.text,
      boxShadow: '0 4px 18px rgba(0,0,0,.22)', border: `1px solid ${C.border}`,
    }}>
      <div role="tablist" style={{ display: 'flex', gap: 2, padding: 2, borderRadius: 9, background: C.surface }}>
        {MODES.map(m => (
          <button key={m.key} type="button" role="tab" aria-selected={mode === m.key}
            onClick={() => setMode(m.key)}
            style={{
              flex: 1, height: 28, border: 0, borderRadius: 7, cursor: 'pointer', font: 'inherit',
              fontSize: 12.5, fontWeight: mode === m.key ? 600 : 400,
              background: mode === m.key ? C.bg : 'transparent',
              color: mode === m.key ? C.activeText : C.text,
              boxShadow: mode === m.key ? '0 1px 2px rgba(0,0,0,.12)' : 'none',
            }}>{m.label}</button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        {mode === 'year' && (
          <label style={{ display: 'grid', gap: 4, fontSize: 12, color: C.muted, flex: 1 }}>
            Year
            <input autoFocus inputMode="numeric" placeholder="1995" maxLength={4} value={year}
              onChange={e => setYear(e.target.value.replace(/\D/g, ''))}
              onKeyDown={e => { if (e.key === 'Enter') apply() }}
              style={{ height: 34, padding: '0 10px', border: `1px solid ${C.border}`, borderRadius: 8,
                font: 'inherit', fontSize: 14, color: C.text, background: C.bg }} />
          </label>
        )}
        {mode === 'between' && <>{input(a, setA, 'From')}{input(b, setB, 'To')}</>}
        {mode === 'before' && input(b, setB, 'Before')}
        {mode === 'after' && input(a, setA, 'After')}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
        {(from || to) && (
          <button type="button" onClick={() => { onApply('', ''); onClose() }} style={{
            height: 32, padding: '0 12px', border: 0, borderRadius: 16, cursor: 'pointer',
            background: 'transparent', color: C.muted, font: 'inherit', fontSize: 13,
          }}>Clear</button>
        )}
        <button type="button" onClick={apply} disabled={!ready} style={{
          height: 32, padding: '0 16px', border: 0, borderRadius: 16,
          cursor: ready ? 'pointer' : 'default', font: 'inherit', fontSize: 13, fontWeight: 500,
          background: ready ? C.activeText : C.border, color: ready ? '#fff' : C.muted,
        }}>Apply</button>
      </div>
    </div>
  )
}

export function DateFilter({ filters, onChange }) {
  const [open, setOpen] = useState(false)
  const { dateFrom: from, dateTo: to } = filters
  const label = dateLabel(from, to)
  const set = (dateFrom, dateTo) => onChange({ ...filters, dateFrom, dateTo })

  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', height: 32, borderRadius: 16, fontSize: 13,
        border: `1px solid ${label ? 'transparent' : C.border}`,
        background: label ? C.activeBg : 'transparent', color: label ? C.activeText : C.text,
      }}>
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
          aria-label={label ? `Date: ${label}` : 'Filter by date'}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, height: '100%',
            padding: label ? '0 4px 0 10px' : '0 8px 0 10px', border: 0, borderRadius: 16,
            background: 'transparent', color: 'inherit', cursor: 'pointer', font: 'inherit',
          }}>
          <CalendarDays size={14} />
          <span style={{ whiteSpace: 'nowrap' }}>{label || 'Date'}</span>
          {!label && <ChevronDown size={14} style={{ color: C.muted }} />}
        </button>
        {label && (
          <button type="button" onClick={() => set('', '')} aria-label="Stop filtering by date" style={{
            display: 'grid', placeItems: 'center', width: 24, height: 24, marginRight: 4, border: 0,
            borderRadius: '50%', background: 'transparent', color: 'inherit', cursor: 'pointer',
          }}><X size={14} /></button>
        )}
      </span>
      {open && <DateMenu from={from} to={to} onApply={set} onClose={() => setOpen(false)} />}
    </span>
  )
}
