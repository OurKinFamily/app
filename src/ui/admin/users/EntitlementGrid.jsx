import { Check, Minus } from 'lucide-react'
import { C } from '../../tokens'
import { card } from './userStyles'

/**
 * Every entitlement, what it reaches, and where that answer comes from.
 *
 * Controlled: the page owns the data and saves each click; this only draws it
 * and reports what was clicked. The catalogue (groups, labels, scopes) comes
 * from the server.
 *
 * Two modes:
 *   role  — editing a role itself. `grants` is { KEY: scope|null }. A tick
 *           grants, an untick revokes, the dropdown re-scopes.
 *   user  — one person. `roleGrants` is what their roles give
 *           ({ KEY: { role, scope } }), `overrides` their exceptions
 *           ({ KEY: { off: true } | { scope } }). An exception always beats the
 *           role. The checkbox undoes an add or a remove; a changed scope is put
 *           back from its "changed" tag.
 *
 * `locked` (the owner) shows everything ticked and untouchable.
 */
export function EntitlementGrid({ catalog, mode = 'user', grants = {}, roleGrants = {}, overrides = {},
                                  locked, onChange }) {
  const scopesFor = kind => catalog.scopes[kind] || []

  function stateOf(key) {
    if (mode === 'role') {
      const on = key in grants
      return { on, scope: grants[key] ?? 'all', state: null }
    }
    const r = roleGrants[key], o = overrides[key]
    const on = locked || (o ? !o.off : !!r)
    const state = locked ? 'owner' : !o ? (r ? 'role' : null)
      : o.off ? 'removed' : r ? (o.scope !== r.scope ? 'rescoped' : 'role') : 'added'
    return { on, scope: o?.scope ?? r?.scope ?? 'all', state, role: r }
  }

  // Each handler reports one intent; the page turns it into an api call.
  function toggle(item) {
    const { on, role } = stateOf(item.key)
    const scope = item.acts_on ? 'all' : null
    if (mode === 'role') return onChange(on ? { key: item.key, revoke: true } : { key: item.key, scope })
    if (on) return onChange(role ? { key: item.key, override: 'revoke' } : { key: item.key, clear: true })
    return onChange(role ? { key: item.key, clear: true } : { key: item.key, override: 'grant', scope })
  }
  function rescope(item, scope) {
    if (mode === 'role') return onChange({ key: item.key, scope })
    const r = roleGrants[item.key]
    return onChange(r && r.scope === scope ? { key: item.key, clear: true }
      : { key: item.key, override: 'grant', scope })
  }

  return (
    <div style={{ ...card, padding: '6px 0' }}>
      {catalog.groups.map(({ group, items }) => (
        <div key={group} style={{ padding: '10px 16px 6px' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.muted, marginBottom: 4 }}>{group}</div>
          {items.map(item => {
            const st = stateOf(item.key)
            // Owner only, for now (Manage, Admin, Design and their work): shown
            // so it's clear it exists, but greyed and unclickable — the api
            // ignores and refuses grants of it anyway. The owner's own page
            // (locked) still shows everything ticked.
            const ownerOnly = item.owner_only && !locked
            const { on, scope, state, role } = ownerOnly ? { on: false } : st
            return (
              <div key={item.key} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center',
                                           gap: '4px 12px', padding: '7px 0' }}>
                <Box on={on} added={state === 'added'} removed={state === 'removed'}
                     locked={locked || ownerOnly} label={item.label} onClick={() => toggle(item)} />
                <div style={{ flex: '1 1 200px', minWidth: 0, opacity: ownerOnly ? 0.6 : 1 }}>
                  <div style={{ fontSize: 14 }}>
                    {item.label}
                    {ownerOnly && (
                      <span style={{ marginLeft: 8, padding: '0 7px', borderRadius: 9, fontSize: 11,
                                     background: C.surface, border: `1px solid ${C.border}`, color: C.muted }}>
                        Owner only for now
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: C.muted, fontFamily: 'ui-monospace, monospace' }}>{item.key}</div>
                </div>
                {item.acts_on && on && (
                  <ScopePicker options={scopesFor(item.acts_on)} value={locked ? 'all' : scope} disabled={locked}
                               changed={state === 'rescoped' || state === 'added'}
                               onChange={v => rescope(item, v)} />
                )}
                {mode === 'user' && !ownerOnly && (
                  <Source state={state} role={role?.role}
                          roleScope={scopesFor(item.acts_on).find(s => s.key === role?.scope)?.label}
                          onReset={() => onChange({ key: item.key, clear: true })} />
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function Box({ on, added, removed, locked, label, onClick }) {
  return (
    <button type="button" disabled={locked} onClick={onClick} aria-pressed={!!on} aria-label={label} style={{
      width: 22, height: 22, borderRadius: 6, flexShrink: 0, display: 'grid', placeItems: 'center',
      border: on ? 0 : `1.5px solid ${removed ? '#d93025' : '#9aa0a6'}`,
      background: on ? (added ? '#137333' : C.activeText) : C.bg,
      color: '#fff', cursor: locked ? 'default' : 'pointer', opacity: locked ? 0.5 : 1,
    }}>
      {on && <Check size={15} strokeWidth={3} />}
    </button>
  )
}

/** "on photos they're in ▾" — the second layer, inline in the row. */
function ScopePicker({ options, value, onChange, disabled, changed }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.muted }}>
      on
      <select value={value} disabled={disabled} onChange={e => onChange(e.target.value)} style={{
        height: 30, padding: '0 8px', borderRadius: 8, font: 'inherit', fontSize: 13,
        border: `1px solid ${changed ? '#81c995' : C.border}`,
        background: changed ? '#e6f4ea' : C.bg, color: C.text, cursor: disabled ? 'default' : 'pointer',
      }}>
        {options.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
    </label>
  )
}

function Source({ state, role, roleScope, onReset }) {
  const tag = (bg, fg, icon, text) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '2px 8px',
                   borderRadius: 10, background: bg, color: fg, whiteSpace: 'nowrap' }}>
      {icon}{text}
    </span>
  )
  switch (state) {
    case 'owner': return tag(C.surface, C.muted, null, 'owner')
    case 'removed': return tag('#fce8e6', '#a50e0e', <Minus size={12} />, `removed (${role} has it)`)
    // The one override the checkbox can't undo: a different scope. The tag puts it back.
    case 'rescoped': return (
      <button type="button" onClick={onReset} title={`Go back to ${role}'s: ${roleScope}`}
              style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer' }}>
        {tag('#e6f4ea', '#137333', null, `changed — ${role}: ${roleScope} · reset`)}
      </button>
    )
    case 'role': return tag(C.surface, C.muted, null, `from ${role}`)
    default: return null   // added just for them: the green tick says it
  }
}
