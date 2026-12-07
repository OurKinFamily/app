import { useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { C } from './tokens'
import { GROUPS, groupFacts, factWhen, getFacts, addFact, editFact, deleteFact } from '../lib/lifeFacts'
import { usePersonPermissions } from '../lib/usePersonPermissions'

/**
 * Life details: the dated, sourced facts of a life — work, homes, schooling,
 * service, arrival, faith, what a draft card says they looked like.
 *
 * Grouped by kind, each kind read oldest first, so "Work" reads as a career:
 * shoemaker 1917, student 1920, shoe worker 1939. Where a fact came from (a
 * census page, a draft card) sits under it in small type — the archive's
 * proof, there for anyone who wants to check, out of the way for anyone who
 * doesn't.
 *
 * Read-only on the Biography tab; `editable` (Biography > Details) adds the
 * Add button and the pencils, each behind its own flag. Nothing renders when
 * there are no facts and there is nothing to add.
 */
export function LifeFacts({ personId, editable = false }) {
  const may = usePersonPermissions()
  const [data, setData] = useState(null)
  const [editing, setEditing] = useState(null)   // a fact, or {} for a new one
  const [error, setError] = useState(null)

  const load = () => getFacts(personId).then(setData).catch(() => setData({ facts: [], hidden: false }))
  useEffect(() => { load() }, [personId])  // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return null
  if (data.hidden) return null
  const canAdd = editable && may.addLifeFacts
  if (!data.facts.length && !canAdd) return null

  const save = async fact => {
    setError(null)
    try {
      if (fact.id) await editFact(personId, fact.id, strip(fact))
      else await addFact(personId, strip(fact))
      setEditing(null); load()
    } catch (e) { setError(e.message) }
  }
  const remove = async fact => {
    setError(null)
    try { await deleteFact(personId, fact.id); setEditing(null); load() } catch (e) { setError(e.message) }
  }

  return (
    <section style={{ margin: '0 0 28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: C.text, margin: 0 }}>Life details</h3>
        {canAdd && !editing && (
          <button type="button" onClick={() => setEditing({})} style={addBtn} aria-label="Add a life detail">
            <Plus size={13} /> Add
          </button>
        )}
      </div>

      {editing && !editing.id && (
        <FactForm fact={editing} onSave={save} onCancel={() => setEditing(null)} error={error} />
      )}

      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {groupFacts(data.facts).map(([type, label, list]) => (
          <div key={type}>
            <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 4 }}>{label}</div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
              {list.map(f => editing?.id === f.id
                ? <li key={f.id}><FactForm fact={editing} onSave={save} onCancel={() => setEditing(null)}
                    onDelete={may.deleteLifeFacts ? () => remove(f) : null} error={error} /></li>
                : <FactRow key={f.id} fact={f} canEdit={editable && may.editLifeFacts && !editing} onEdit={() => setEditing(f)} />)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

function FactRow({ fact, canEdit, onEdit }) {
  const when = factWhen(fact)
  const sub = [fact.detail, fact.place].filter(Boolean).join(' · ')
  return (
    <li style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, color: C.text }}>
          {when && <span style={{ color: C.muted }}>{when} · </span>}
          {fact.value}
          {fact.confidence === 'possible' && <span style={{ color: C.muted }}> (maybe)</span>}
        </div>
        {sub && <div style={{ fontSize: 12.5, color: C.text, opacity: 0.8 }}>{sub}</div>}
        {(fact.source_title || fact.source_note) && (
          <div style={{ fontSize: 11.5, color: C.muted }}>
            From {fact.source_title || fact.source_note}
          </div>
        )}
      </div>
      {canEdit && (
        <button type="button" onClick={onEdit} aria-label={`Edit ${fact.value}`} style={ghost}>
          <Pencil size={13} />
        </button>
      )}
    </li>
  )
}

const BLANK = { type: 'occupation', value: '', detail: '', date: '', date_precision: 'year',
  end_date: '', end_date_precision: 'year', place: '', source_note: '', confidence: 'probable' }

function FactForm({ fact, onSave, onCancel, onDelete, error }) {
  const [f, setF] = useState({ ...BLANK, ...nullsToBlank(fact) })
  const set = k => e => setF({ ...f, [k]: e.target.value })
  return (
    <form
      onSubmit={e => { e.preventDefault(); onSave(f) }}
      style={{ display: 'grid', gap: 8, padding: 12, border: `1px solid ${C.border}`, borderRadius: 10, margin: '0 0 12px' }}
    >
      <div style={row}>
        <select value={f.type} onChange={set('type')} style={input} aria-label="Kind">
          {GROUPS.map(([t, l]) => <option key={t} value={t}>{l}</option>)}
        </select>
        <input value={f.value} onChange={set('value')} placeholder="What — e.g. shoemaker" style={{ ...input, flex: 2 }} aria-label="What" required />
      </div>
      <input value={f.detail} onChange={set('detail')} placeholder="More — employer, street address, unit…" style={input} aria-label="More" />
      <div style={row}>
        <input value={f.date} onChange={set('date')} placeholder="When — 1917 or 1917-06-05" style={input} aria-label="When" />
        <select value={f.date_precision} onChange={set('date_precision')} style={input} aria-label="How exact">
          <option value="day">to the day</option><option value="month">to the month</option>
          <option value="year">year</option><option value="decade">decade</option>
        </select>
        <input value={f.end_date} onChange={set('end_date')} placeholder="Until (optional)" style={input} aria-label="Until" />
      </div>
      <input value={f.place} onChange={set('place')} placeholder="Where" style={input} aria-label="Where" />
      <div style={row}>
        <input value={f.source_note} onChange={set('source_note')} placeholder="Where we learned it — 1920 census, draft card…" style={{ ...input, flex: 2 }} aria-label="Source" />
        <select value={f.confidence} onChange={set('confidence')} style={input} aria-label="How sure">
          <option value="confirmed">Certain</option><option value="probable">Likely</option><option value="possible">Maybe</option>
        </select>
      </div>
      {error && <div style={{ fontSize: 12.5, color: '#b3261e' }}>{error}</div>}
      <div style={{ ...row, justifyContent: 'flex-end' }}>
        {onDelete && <button type="button" onClick={onDelete} style={{ ...pill, color: '#b3261e', marginRight: 'auto' }}>Delete</button>}
        <button type="button" onClick={onCancel} style={pill}>Cancel</button>
        <button type="submit" style={{ ...pill, background: C.activeText, color: '#fff', border: 0 }}>Save</button>
      </div>
    </form>
  )
}

function nullsToBlank(o) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ?? '']))
}

/** Back to what the api takes: blanks become null, read-only extras dropped. */
function strip(f) {
  const keep = ['type', 'value', 'detail', 'date', 'date_precision', 'end_date', 'end_date_precision',
    'place', 'source_path', 'source_note', 'confidence']
  const out = Object.fromEntries(keep.map(k => [k, f[k] === '' || f[k] === undefined ? null : f[k]]))
  if (!out.date) out.date_precision = null
  if (!out.end_date) out.end_date_precision = null
  return out
}

const row = { display: 'flex', gap: 8, flexWrap: 'wrap' }
const input = {
  flex: 1, minWidth: 120, height: 32, padding: '0 10px', fontSize: 13,
  border: `1px solid ${C.border}`, borderRadius: 8, background: C.bg, color: C.text,
}
const pill = {
  height: 32, padding: '0 14px', borderRadius: 16, fontSize: 13,
  border: `1px solid ${C.border}`, background: 'transparent', color: C.text, cursor: 'pointer',
}
const addBtn = {
  display: 'inline-flex', alignItems: 'center', gap: 4, height: 24, padding: '0 9px',
  borderRadius: 12, fontSize: 12, border: `1px solid ${C.border}`, background: 'transparent',
  color: C.muted, cursor: 'pointer',
}
const ghost = {
  display: 'grid', placeItems: 'center', width: 26, height: 26, flexShrink: 0,
  border: 0, borderRadius: '50%', background: 'transparent', color: C.muted, cursor: 'pointer',
}
