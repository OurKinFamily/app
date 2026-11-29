import { useEffect, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { Avatar } from '../../Avatar'
import { C } from '../../tokens'
import { Pill } from './UserBits'
import { KINDS } from './filterKinds'
import { searchPeople } from '../../../lib/api'

/**
 * Adding a visibility rule: pick a kind, fill it in if it needs it, add it.
 * Rules that follow the person (themself, their family, their circles,
 * everything) add straight away; people and years ask first. Kinds already in
 * place are left out — one of each is enough, and a people rule holds many.
 */
export function AddFilter({ taken = [], onAdd, onCancel }) {
  const [kind, setKind] = useState(null)
  const spec = KINDS.find(k => k.kind === kind)
  const offered = KINDS.filter(k => !k.always && !taken.includes(k.kind))

  if (!spec) {
    const section = (effect, title) => {
      const ks = offered.filter(k => k.effect === effect)
      return ks.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.muted, margin: '4px 0 6px' }}>{title}</div>
          {ks.map(k => (
            <button key={k.kind} type="button"
                    onClick={() => (k.pick ? setKind(k.kind) : onAdd({ kind: k.kind }))} style={{
              display: 'flex', gap: 12, alignItems: 'flex-start', textAlign: 'left', padding: 12, width: '100%',
              marginBottom: 8, border: `1px solid ${C.border}`, borderRadius: 12, background: C.bg,
              cursor: 'pointer', font: 'inherit',
            }}>
              <k.icon size={20} color={effect === 'restrict' ? '#a50e0e' : C.activeText} style={{ marginTop: 1, flexShrink: 0 }} />
              <span>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{k.title}</span>
                <span style={{ display: 'block', fontSize: 13, color: C.muted }}>{k.hint}</span>
              </span>
            </button>
          ))}
        </>
      )
    }
    return (
      <Frame title="Add a rule" onCancel={onCancel}>
        {section('grant', 'Let them see…')}
        {section('restrict', 'But hide…')}
        {offered.length === 0 && <p style={{ margin: 0, fontSize: 14, color: C.muted }}>Every kind is already in place.</p>}
      </Frame>
    )
  }
  const back = () => setKind(null)
  if (spec.pick === 'years') return <Years spec={spec} onBack={back} onCancel={onCancel} onAdd={onAdd} />
  return <People spec={spec} onBack={back} onCancel={onCancel} onAdd={onAdd} />
}

function People({ spec, onBack, onCancel, onAdd }) {
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])
  const [picked, setPicked] = useState([])
  useEffect(() => {
    if (q.trim().length < 2) return undefined
    let live = true
    const t = setTimeout(() => {
      searchPeople(q.trim()).then(r => { if (live) setFound(r.slice(0, 8)) }).catch(() => {})
    }, 200)
    return () => { live = false; clearTimeout(t) }
  }, [q])
  const never = spec.kind === 'never'
  const has = p => picked.some(x => x.id === p.id)
  const pick = p => setPicked(has(p) ? picked.filter(x => x.id !== p.id) : [...picked, p])

  return (
    <Frame title={spec.title} onBack={onBack} onCancel={onCancel}
           footer={<Pill primary onClick={() => picked.length && onAdd({ kind: spec.kind, people: picked.map(p => p.id) })}>
             {picked.length ? 'Add rule' : 'Pick people'}</Pill>}>
      {picked.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {picked.map(p => (
            <span key={p.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 6px 3px 10px',
                                      borderRadius: 14, fontSize: 13,
                                      background: never ? '#fce8e6' : C.activeBg, color: never ? '#a50e0e' : C.activeText }}>
              {p.name}
              <button type="button" onClick={() => pick(p)} aria-label={`Remove ${p.name}`}
                      style={{ border: 0, background: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'grid' }}>
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38, padding: '0 10px',
                      border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 6, background: C.bg }}>
        <Search size={16} color={C.muted} />
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Find a person in the tree"
               style={{ border: 0, outline: 'none', flex: 1, font: 'inherit', fontSize: 14 }} />
      </label>
      <div style={{ maxHeight: 220, overflowY: 'auto' }}>
        {(q.trim().length < 2 ? [] : found).map(p => (
          <button key={p.id} type="button" onClick={() => pick(p)} style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '6px 4px',
            border: 0, background: 'none', cursor: 'pointer', font: 'inherit', fontSize: 14, textAlign: 'left',
          }}>
            <Avatar name={p.name} size={28} />
            <span style={{ flex: 1 }}>{p.name}</span>
            {has(p) && <Check size={16} color={C.activeText} />}
          </button>
        ))}
      </div>
    </Frame>
  )
}

function Years({ spec, onBack, onCancel, onAdd }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const year = v => (/^\d{4}$/.test(v) ? Number(v) : null)
  const ok = year(from) || year(to)
  const box = { width: 90, height: 38, padding: '0 10px', border: `1px solid ${C.border}`,
                borderRadius: 10, font: 'inherit', fontSize: 14 }
  return (
    <Frame title={spec.title} onBack={onBack} onCancel={onCancel}
           footer={<Pill primary onClick={() => ok && onAdd({ kind: 'date', date_from: year(from), date_to: year(to) })}>
             {ok ? 'Add rule' : 'Pick a year'}</Pill>}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, flexWrap: 'wrap' }}>
        From <input inputMode="numeric" placeholder="1990" value={from} onChange={e => setFrom(e.target.value)} style={box} />
        to <input inputMode="numeric" placeholder="now" value={to} onChange={e => setTo(e.target.value)} style={box} />
      </div>
      <p style={{ margin: '10px 0 0', fontSize: 13, color: C.muted }}>Leave one side empty for "or later" / "or earlier".</p>
    </Frame>
  )
}

function Frame({ title, children, footer, onBack, onCancel }) {
  return (
    <div style={{ marginTop: 12, padding: 14, borderRadius: 12, background: C.surface }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        {onBack && (
          <button type="button" onClick={onBack} style={{ border: 0, background: 'none', color: C.activeText,
                  cursor: 'pointer', font: 'inherit', fontSize: 13, padding: 0 }}>‹ Back</button>
        )}
        <span style={{ fontSize: 14, fontWeight: 500, flex: 1 }}>{title}</span>
        <button type="button" onClick={onCancel} aria-label="Cancel"
                style={{ border: 0, background: 'none', color: C.muted, cursor: 'pointer', padding: 2 }}>
          <X size={16} />
        </button>
      </div>
      {children}
      {footer && <div style={{ marginTop: 12 }}>{footer}</div>}
    </div>
  )
}
