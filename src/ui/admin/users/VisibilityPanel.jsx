import { useState } from 'react'
import { Eye, Plus, X } from 'lucide-react'
import { C } from '../../tokens'
import { Pill } from './UserBits'
import { card } from './userStyles'
import { AddFilter } from './AddFilter'
import { KINDS } from './filterKinds'

/**
 * Layer one: what exists for this user at all. None means everything. More
 * than one narrows — each filter is another AND, so "Owen's family" + "2000
 * or later" is Owen's family from 2000 on, never more. "Never" filters sit
 * apart in red: they beat everything else.
 *
 * DESIGN ONLY: adding and removing change local state.
 */
export function VisibilityPanel({ filters: initial, locked }) {
  const [filters, setFilters] = useState(initial)
  const [adding, setAdding] = useState(false)

  return (
    <div style={{ ...card, padding: 16, marginBottom: 16 }}>
      {locked || !filters.length ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
          <Eye size={18} color="#137333" />
          <span><b style={{ fontWeight: 500 }}>Everything.</b>{' '}
            <span style={{ color: C.muted }}>No filters.</span></span>
        </div>
      ) : (
        <>
          <p style={{ margin: '0 0 10px', fontSize: 13, color: C.muted }}>
            Only what matches <b style={{ fontWeight: 500 }}>all</b> of these:
          </p>
          {filters.map(f => {
            const spec = KINDS.find(k => k.kind === f.kind) || KINDS[0]
            const never = f.kind === 'never'
            return (
              <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                                          marginBottom: 6, borderRadius: 10, fontSize: 14,
                                          background: never ? '#fce8e6' : C.surface, color: never ? '#a50e0e' : C.text }}>
                <spec.icon size={16} color={never ? '#a50e0e' : C.muted} />
                <span style={{ flex: 1 }}>{f.label}</span>
                <button type="button" aria-label="Remove filter"
                        onClick={() => setFilters(filters.filter(x => x !== f))}
                        style={{ border: 0, background: 'none', color: 'inherit', opacity: 0.7, cursor: 'pointer', padding: 2 }}>
                  <X size={15} />
                </button>
              </div>
            )
          })}
        </>
      )}
      {!locked && (adding
        ? <AddFilter onCancel={() => setAdding(false)}
                     onAdd={f => { setFilters([...filters, f]); setAdding(false) }} />
        : (
          <div style={{ marginTop: 12 }}>
            <Pill onClick={() => setAdding(true)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Plus size={15} />Add a filter</span>
            </Pill>
          </div>
        ))}
    </div>
  )
}
