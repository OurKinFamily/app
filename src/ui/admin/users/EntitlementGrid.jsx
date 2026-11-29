import { useState } from 'react'
import { Check, Minus } from 'lucide-react'
import { C } from '../../tokens'
import { ENTITLEMENT_GROUPS, ROLES, SCOPES } from './entitlementsFixtures'
import { card } from './userStyles'

/**
 * Every entitlement, what it reaches, and where that answer comes from.
 *
 * Two layers. What they can SEE is decided above this (the visibility
 * filters). Here, each entitlement that acts on photos or people also carries
 * a scope — of what they can see, which part it reaches. "Write captions on
 * photos they're in" rather than on every photo.
 *
 * Roles are live and carry scopes too: "from Family". A per-person override
 * wins over the role — added, removed, or re-scoped. The checkbox undoes an
 * add or a remove; a changed scope is undone from its "changed" tag.
 *
 * `asRole` edits a role itself rather than a person: the role's own flags come
 * in as `overrides`, and there's no "from Family" to show — this is Family.
 *
 * DESIGN ONLY: changes stay in local state.
 */
export function EntitlementGrid({ roles = [], overrides = {}, locked, asRole }) {
  const [over, setOver] = useState(overrides)

  const fromRole = flag => {
    const role = roles.find(r => flag in (ROLES[r] || {}))
    return role ? { role, scope: ROLES[role][flag] } : null
  }
  const set = (flag, value) => setOver(o => {
    const next = { ...o }
    if (value === undefined) delete next[flag]; else next[flag] = value
    return next
  })

  function toggle(flag, kind) {
    const r = fromRole(flag), o = over[flag]
    const on = o ? !o.off : !!r
    if (on) set(flag, r ? { off: true } : undefined)
    else set(flag, r ? undefined : { scope: kind ? 'all' : null })
  }
  function rescope(flag, scope) {
    const r = fromRole(flag)
    set(flag, r && r.scope === scope ? undefined : { scope })
  }

  return (
    <div style={{ ...card, padding: '6px 0' }}>
      {ENTITLEMENT_GROUPS.map(({ group, items }) => (
        <div key={group} style={{ padding: '10px 16px 6px' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.muted, marginBottom: 4 }}>{group}</div>
          {items.map(([flag, text, kind]) => {
            const r = fromRole(flag), o = over[flag]
            const on = locked || (o ? !o.off : !!r)
            const scope = o?.scope ?? r?.scope ?? 'all'
            const state = locked ? 'owner' : !o ? (r ? 'role' : null)
              : o.off ? 'removed' : r ? (o.scope !== r.scope ? 'rescoped' : 'role') : 'added'
            return (
              <div key={flag} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center',
                                       gap: '4px 12px', padding: '7px 0' }}>
                <Box on={on} added={!asRole && state === 'added'} removed={state === 'removed'}
                     locked={locked} label={text} onClick={() => toggle(flag, kind)} />
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ fontSize: 14 }}>{text}</div>
                  <div style={{ fontSize: 11.5, color: C.muted, fontFamily: 'ui-monospace, monospace' }}>{flag}</div>
                </div>
                {kind && on && (
                  <ScopePicker kind={kind} value={locked ? 'all' : scope} disabled={locked}
                               changed={!asRole && (state === 'rescoped' || state === 'added')}
                               onChange={v => rescope(flag, v)} />
                )}
                {!asRole && <Source state={state} role={r?.role} roleScope={r?.scope} kind={kind}
                        onReset={() => set(flag, undefined)} />}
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
function ScopePicker({ kind, value, onChange, disabled, changed }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.muted }}>
      on
      <select value={value} disabled={disabled} onChange={e => onChange(e.target.value)} style={{
        height: 30, padding: '0 8px', borderRadius: 8, font: 'inherit', fontSize: 13,
        border: `1px solid ${changed ? '#81c995' : C.border}`,
        background: changed ? '#e6f4ea' : C.bg, color: C.text, cursor: disabled ? 'default' : 'pointer',
      }}>
        {SCOPES[kind].map(([v, label]) => <option key={v} value={v}>{label}</option>)}
      </select>
    </label>
  )
}

function Source({ state, role, roleScope, kind, onReset }) {
  const tag = (bg, fg, icon, text) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '2px 8px',
                   borderRadius: 10, background: bg, color: fg, whiteSpace: 'nowrap' }}>
      {icon}{text}
    </span>
  )
  const roleScopeLabel = kind && SCOPES[kind].find(([v]) => v === roleScope)?.[1]
  switch (state) {
    case 'owner': return tag(C.surface, C.muted, null, 'owner')
    // Added just for them needs no words: the green tick says it.
    case 'added': return null
    case 'removed': return tag('#fce8e6', '#a50e0e', <Minus size={12} />, `removed (${role} has it)`)
    // The one override the checkbox can't undo: a different scope. The tag
    // itself puts it back.
    case 'rescoped': return (
      <button type="button" onClick={onReset} title={`Go back to ${role}'s: ${roleScopeLabel}`}
              style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer' }}>
        {tag('#e6f4ea', '#137333', null, `changed — ${role}: ${roleScopeLabel} · reset`)}
      </button>
    )
    case 'role': return tag(C.surface, C.muted, null, `from ${role}`)
    default: return null
  }
}
