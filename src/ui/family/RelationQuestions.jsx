import { Choices, Note } from '../Field'
import { displayName } from '../../lib/people'
import { PersonChooser } from './PersonChooser'
import { C } from '../tokens'

/**
 * The questions that depend on how they're related — the "smart" part.
 *
 * Each relationship asks only what the graph needs to link everybody up
 * properly: a child's other parent, whether a new parent was married to the
 * one already recorded, which parents a sibling shares, which children a
 * spouse is a parent of. Every answer has a sensible default, so the common
 * case is one click.
 */
export function RelationQuestions({ person, relatives, a, set }) {
  const me = displayName(person)
  const parents = relatives?.parents || []
  const spouses = relatives?.spouses || []
  const children = relatives?.children || []
  const siblings = relatives?.siblings || []

  if (a.relation === 'child') {
    const options = [
      ...spouses.map(s => ({ value: s.id, label: displayName(s) + (s.ended ? ' (former)' : '') })),
      { value: 'other', label: 'Someone else' },
      { value: 'unknown', label: 'Not known' },
    ]
    const picked = a.otherParent === 'unknown' ? 'unknown'
      : a.otherParent?.isNewPartner ? 'other'
        : a.otherParent?.id || null
    return (
      <Q label={`Who is the other parent?`}>
        <Choices
          options={options}
          value={picked}
          onChange={v => set({
            otherParent: v === 'unknown' ? 'unknown'
              : v === 'other' ? { isNewPartner: true }
                : spouses.find(s => s.id === v),
          })}
        />
        {a.otherParent?.isNewPartner && (
          <PersonChooser
            value={a.otherParent.id || a.otherParent.isNew ? a.otherParent : null}
            onChange={p => set({ otherParent: p ? { ...p, isNewPartner: true } : { isNewPartner: true } })}
            exclude={[person.id]}
          />
        )}
      </Q>
    )
  }

  if (a.relation === 'parent') {
    if (parents.length >= 2) {
      return (
        <Note>
          {me} already has two parents recorded ({parents.map(displayName).join(' and ')}). A
          third would usually be a step-parent — add them as a spouse of one of those instead.
        </Note>
      )
    }
    const other = parents[0]
    return (
      <>
        {other && (
          <Q label={`Were they and ${displayName(other)} married?`}>
            <Choices
              options={[
                { value: 'married', label: 'Married' },
                { value: 'ended', label: 'Divorced' },
                { value: 'no', label: 'No' },
                { value: 'unsure', label: 'Not sure' },
              ]}
              value={a.marriedToOther || 'married'}
              onChange={v => set({ marriedToOther: v })}
            />
          </Q>
        )}
        {siblings.length > 0 && (
          <Q label={`Also a parent of ${me}'s brothers and sisters?`}>
            <Checks people={siblings} on={a.alsoParentOf} set={s => set({ alsoParentOf: s })} />
          </Q>
        )}
      </>
    )
  }

  if (a.relation === 'sibling') {
    if (!parents.length) {
      return (
        <Note>
          Brothers and sisters are linked through their parents, and {me} has none recorded
          yet. Add {me}&rsquo;s parents first (choose Parent above), and the siblings follow.
        </Note>
      )
    }
    const options = [
      ...(parents.length > 1 ? [{ value: 'both', label: 'Both' }] : []),
      ...parents.map(p => ({ value: parents.length > 1 ? p.id : 'both', label: `${parents.length > 1 ? 'Only ' : ''}${displayName(p)}` })),
    ]
    return (
      <Q label="Which parents do they share?">
        <Choices options={options} value={a.sharedParents || 'both'} onChange={v => set({ sharedParents: v })} />
      </Q>
    )
  }

  if (a.relation === 'spouse') {
    return (
      <>
        <Q label="Still married?">
          <Choices
            options={[
              { value: 'married', label: 'Married' },
              { value: 'ended', label: 'Divorced' },
              { value: 'widowed', label: 'Widowed' },
            ]}
            value={a.marriage || 'married'}
            onChange={v => set({ marriage: v })}
          />
        </Q>
        {children.length > 0 && (
          <Q label={`Are they a parent of any of ${me}'s children?`}>
            <Checks people={children} on={a.alsoParentOf} set={s => set({ alsoParentOf: s })} />
          </Q>
        )}
      </>
    )
  }
  return null
}

export function Q({ label, children }) {
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  )
}

function Checks({ people, on, set }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginBottom: 12 }}>
      {people.map(p => (
        <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={!!on?.has(p.id)}
            onChange={e => {
              const next = new Set(on || [])
              if (e.target.checked) next.add(p.id)
              else next.delete(p.id)
              set(next)
            }}
            style={{ width: 15, height: 15, accentColor: C.activeText, cursor: 'pointer' }}
          />
          {displayName(p)}
        </label>
      ))}
    </div>
  )
}
