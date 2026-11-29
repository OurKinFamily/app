import { useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { Avatar } from '../../Avatar'
import { C } from '../../tokens'
import { Pill } from './UserBits'
import { KINDS, PEOPLE } from './filterKinds'

/**
 * Adding a visibility filter: pick a kind, fill it in, add it.
 *
 * Every kind narrows — none can ever show more than before. People who fall
 * outside a people filter don't exist for this user anywhere in the app: no
 * page, no place in the tree, no name on a face.
 *
 * DESIGN ONLY: people are a stand-in list; adding just hands a label back.
 */
export function AddFilter({ onAdd, onCancel }) {
  const [kind, setKind] = useState(null)
  const spec = KINDS.find(k => k.kind === kind)

  if (!spec) {
    return (
      <Frame title="What kind of filter?" onCancel={onCancel}>
        <div style={{ display: 'grid', gap: 8 }}>
          {KINDS.map(k => (
            <button key={k.kind} type="button" style={{
              display: 'flex', gap: 12, alignItems: 'flex-start', textAlign: 'left', padding: 12,
              border: `1px solid ${C.border}`, borderRadius: 12, background: C.bg, cursor: 'pointer', font: 'inherit',
            }} onClick={() => (k.kind === 'circles'
              // Their own circles — nothing to fill in, it follows them.
              ? onAdd({ kind: 'circles', label: 'People in their circles' })
              : setKind(k.kind))}>
              <k.icon size={20} color={k.kind === 'never' ? '#a50e0e' : C.activeText} style={{ marginTop: 1, flexShrink: 0 }} />
              <span>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{k.title}</span>
                <span style={{ display: 'block', fontSize: 13, color: C.muted }}>{k.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Frame>
    )
  }

  const back = () => setKind(null)
  if (kind === 'date') return <Years spec={spec} onBack={back} onCancel={onCancel} onAdd={onAdd} />
  return <People spec={spec} single={kind === 'relative'} onBack={back} onCancel={onCancel} onAdd={onAdd} />
}

function People({ spec, single, onBack, onCancel, onAdd }) {
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState([])
  const shown = PEOPLE.filter(p => p.toLowerCase().includes(q.toLowerCase()))
  const pick = name => setPicked(single ? [name]
    : picked.includes(name) ? picked.filter(p => p !== name) : [...picked, name])
  const label = spec.kind === 'relative' ? `${picked[0]} and their immediate family`
    : `${spec.kind === 'never' ? 'Never' : 'Only'}: ${picked.join(', ')}`

  return (
    <Frame title={spec.title} onBack={onBack} onCancel={onCancel}
           footer={<Pill primary onClick={() => picked.length && onAdd({ kind: spec.kind, label })}>
             {picked.length ? 'Add filter' : single ? 'Pick someone' : 'Pick people'}</Pill>}>
      {picked.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {picked.map(p => (
            <span key={p} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 6px 3px 10px',
                                   borderRadius: 14, fontSize: 13,
                                   background: spec.kind === 'never' ? '#fce8e6' : C.activeBg,
                                   color: spec.kind === 'never' ? '#a50e0e' : C.activeText }}>
              {p}
              <button type="button" onClick={() => pick(p)} aria-label={`Remove ${p}`}
                      style={{ border: 0, background: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'grid' }}>
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38, padding: '0 10px',
                      border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 6 }}>
        <Search size={16} color={C.muted} />
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Find a person in the tree"
               style={{ border: 0, outline: 'none', flex: 1, font: 'inherit', fontSize: 14 }} />
      </label>
      <div style={{ maxHeight: 220, overflowY: 'auto' }}>
        {shown.map(p => {
          const on = picked.includes(p)
          return (
            <button key={p} type="button" onClick={() => pick(p)} style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '6px 4px',
              border: 0, background: 'none', cursor: 'pointer', font: 'inherit', fontSize: 14, textAlign: 'left',
            }}>
              <Avatar name={p} size={28} />
              <span style={{ flex: 1 }}>{p}</span>
              {on && <Check size={16} color={C.activeText} />}
            </button>
          )
        })}
      </div>
    </Frame>
  )
}

function Years({ spec, onBack, onCancel, onAdd }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const label = from && to ? `Taken ${from}–${to}` : from ? `Taken ${from} or later` : to ? `Taken ${to} or earlier` : ''
  const box = { width: 90, height: 38, padding: '0 10px', border: `1px solid ${C.border}`,
                borderRadius: 10, font: 'inherit', fontSize: 14 }
  return (
    <Frame title={spec.title} onBack={onBack} onCancel={onCancel}
           footer={<Pill primary onClick={() => label && onAdd({ kind: 'date', label })}>
             {label ? 'Add filter' : 'Pick a year'}</Pill>}>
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
