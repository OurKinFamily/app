import { useState } from 'react'
import { Eye, EyeOff, Plus, X } from 'lucide-react'
import { C } from '../../tokens'
import { Pill } from './UserBits'
import { card } from './userStyles'
import { AddFilter } from './AddFilter'
import { describeFilter, kindOf } from './filterKinds'

/**
 * Layer one: what exists for this person at all.
 *
 * Grants add up; with none they see nothing. Restrictions ("never these
 * people", certain years) cut down afterwards and always win, so they sit
 * apart, in red. Controlled — the page saves each add and remove.
 */
export function VisibilityPanel({ filters, locked, onAdd, onRemove }) {
  const [adding, setAdding] = useState(false)
  const grants = filters.filter(f => kindOf(f.kind).effect === 'grant')
  const limits = filters.filter(f => kindOf(f.kind).effect === 'restrict')
  // One of each kind; except people / never, which can be added again (each holds a list).
  const taken = filters.map(f => f.kind).filter(k => k !== 'people' && k !== 'never')

  if (locked) {
    return (
      <div style={{ ...card, padding: 16, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
        <Eye size={18} color="#137333" /> <b style={{ fontWeight: 500 }}>Everything, always.</b>
        <span style={{ color: C.muted }}>The owner sees the whole archive.</span>
      </div>
    )
  }
  return (
    <div style={{ ...card, padding: 16, marginBottom: 16 }}>
      {grants.length === 0 ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
          <EyeOff size={18} color="#a50e0e" />
          <span><b style={{ fontWeight: 500 }}>Nothing yet.</b>{' '}
            <span style={{ color: C.muted }}>With no rules, they can't see any photos.</span></span>
        </div>
      ) : (
        <>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: C.muted }}>They can see:</p>
          {grants.map(f => <Rule key={f.id} f={f} onRemove={() => onRemove(f.id)} />)}
        </>
      )}
      {limits.length > 0 && (
        <>
          <p style={{ margin: '12px 0 8px', fontSize: 13, color: C.muted }}>But always hidden:</p>
          {limits.map(f => <Rule key={f.id} f={f} restrict onRemove={() => onRemove(f.id)} />)}
        </>
      )}
      {adding
        ? <AddFilter taken={taken} onCancel={() => setAdding(false)}
                     onAdd={async f => { if (await onAdd(f)) setAdding(false) }} />
        : (
          <div style={{ marginTop: 12 }}>
            <Pill onClick={() => setAdding(true)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Plus size={15} />Add a rule</span>
            </Pill>
          </div>
        )}
    </div>
  )
}

function Rule({ f, restrict, onRemove }) {
  const Icon = kindOf(f.kind).icon
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', marginBottom: 6,
                  borderRadius: 10, fontSize: 14,
                  background: restrict ? '#fce8e6' : C.surface, color: restrict ? '#a50e0e' : C.text }}>
      <Icon size={16} color={restrict ? '#a50e0e' : C.muted} />
      <span style={{ flex: 1 }}>{describeFilter(f)}</span>
      <button type="button" aria-label="Remove rule" onClick={onRemove}
              style={{ border: 0, background: 'none', color: 'inherit', opacity: 0.7, cursor: 'pointer', padding: 2 }}>
        <X size={15} />
      </button>
    </div>
  )
}
