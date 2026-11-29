import { C } from './tokens'
import { FAMILY_FILTERS } from '../lib/familyFilters'

/**
 * Which part of the signed-in person's family to show, counted in marriage
 * steps (their own marriage is free). Shared by the Family and Scrapbooks
 * pages; the api works each out (app.auth.scope.family_tiers) and only ever
 * narrows what the viewer's scope already allows. Extended is the default
 * (Stephen, 2026-11-29).
 */
export function FamilyFilter({ value, onChange }) {
  return (
    <div role="group" aria-label="Whose family" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {FAMILY_FILTERS.map(([key, label, hint]) => {
        const on = value === key
        return (
          <button key={key} type="button" aria-pressed={on} onClick={() => onChange(key)} title={hint}
                  style={{
                    height: 30, padding: '0 13px', borderRadius: 15, cursor: 'pointer',
                    font: 'inherit', fontSize: 12.5, fontWeight: 500,
                    border: `1px solid ${on ? C.activeText : C.border}`,
                    background: on ? C.activeBg : C.bg, color: on ? C.activeText : C.text,
                  }}>
            {label}
          </button>
        )
      })}
    </div>
  )
}
