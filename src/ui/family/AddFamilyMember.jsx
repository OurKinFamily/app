import { useState } from 'react'
import { UserPlus, Link2, Info } from 'lucide-react'
import { Modal } from '../Modal'
import { Choices, Field, Note } from '../Field'
import { modalButton } from '../../lib/modalButton'
import { displayName } from '../../lib/people'
import { PersonChooser } from './PersonChooser'
import { RelationQuestions, Q } from './RelationQuestions'
import { planFamilyAdd, readyToAdd, runFamilyAdd } from '../../lib/familyAdd'
import { ParentPair } from './ParentPair'
import { C } from '../tokens'

/**
 * Add a family member — one dialog that asks the right follow-up questions
 * for the relationship, so a new parent gets joined to the other parent, a
 * child to both, a sibling through the parents they share.
 *
 * What it will do is listed before it does it (lib/familyAdd) — the same
 * steps that are then saved, one ordinary api call each.
 *
 * Order: how they're related → who → the questions that relationship needs →
 * the optional facts about somebody new → what will happen.
 */

const RELATIONS = [
  { value: 'parent', label: 'Parent' },
  { value: 'child', label: 'Child' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'spouse', label: 'Spouse' },
]

function defaultsFor(relation, relatives) {
  const spouses = relatives?.spouses || []
  const current = spouses.filter(s => !s.ended)
  return {
    relation,
    // A child's other parent is nearly always the current spouse.
    otherParent: relation === 'child' && current.length === 1 ? current[0] : null,
    // A new parent of somebody is, more often than not, their siblings' too.
    alsoParentOf: new Set(relation === 'parent' ? (relatives?.siblings || []).map(s => s.id) : []),
    sharedParents: 'both',
    marriedToOther: 'married',
    marriage: 'married',
  }
}

export function AddFamilyMember({ person, relatives, onClose, onSaved, canCreate = true }) {
  const [a, setA] = useState({ relation: null, who: null, sex: null, living: 'yes', born: '', died: '' })
  const set = patch => setA(cur => ({ ...cur, ...patch }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Nobody's parents recorded yet: ask for the pair, not one at a time.
  const pair = a.relation === 'parent' && !(relatives?.parents || []).length
  // …and no sibling without a parent to share: say so before asking who.
  const noWay = a.relation === 'sibling' && !(relatives?.parents || []).length
  const steps = planFamilyAdd(person, relatives, a)
  const ready = readyToAdd(relatives, a)

  async function save() {
    setSaving(true)
    setError(null)
    const result = await runFamilyAdd(steps)
    if (result.ok) { onSaved?.(); return }
    setSaving(false)
    // Some of it may have saved: say how much, so nobody adds it all twice.
    setError(result.done
      ? `Saved the first ${result.done} of ${steps.length} steps, then something went wrong. Check the family below before trying the rest.`
      : 'That did not save. Try again?')
  }

  return (
    <Modal
      title={`Add to ${displayName(person)}'s family`}
      onClose={onClose}
      width={500}
      footer={
        <>
          <button type="button" onClick={onClose} style={modalButton(false)}>Cancel</button>
          <button type="button" disabled={!ready || saving} onClick={save} style={modalButton(true, !ready || saving)}>
            {saving ? 'Saving…' : 'Add them'}
          </button>
        </>
      }
    >
      {error && <Note tone="bad">{error}</Note>}

      <Q label="How are they related?">
        <Choices
          options={RELATIONS}
          value={a.relation}
          onChange={r => setA(cur => ({ ...cur, ...defaultsFor(r, relatives) }))}
        />
      </Q>

      {pair && <ParentPair person={person} a={a} set={set} />}

      {a.relation && !pair && !noWay && (
        <Q label="Who?">
          <PersonChooser value={a.who} onChange={who => set({ who })} canCreate={canCreate} exclude={[person.id]} />
          <div style={{ height: 12 }} />
        </Q>
      )}

      {a.relation && !pair && (a.who || noWay) && <RelationQuestions person={person} relatives={relatives} a={a} set={set} />}

      {!pair && a.who?.isNew && (
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 4 }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>About them <span style={{ opacity: 0.7 }}>· all optional</span></div>
          <Choices
            options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]}
            value={a.sex}
            onChange={sex => set({ sex })}
          />
          <Choices
            options={[{ value: 'yes', label: 'Living' }, { value: 'no', label: 'Passed' }, { value: 'unsure', label: 'Not sure' }]}
            value={a.living}
            onChange={living => set({ living })}
          />
          <div style={{ display: 'grid', gridTemplateColumns: a.living === 'no' ? '1fr 1fr' : '1fr', gap: 10 }}>
            <Field label="Born" optional value={a.born} onChange={born => set({ born })} placeholder="1942, or 1942-06-11" />
            {a.living === 'no' && (
              <Field label="Passed" optional value={a.died} onChange={died => set({ died })} placeholder="2011" />
            )}
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: C.surface }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 6 }}>What this will do</div>
          {steps.map((s, i) => {
            const Icon = s.kind === 'create' ? UserPlus : s.kind === 'link' ? Link2 : Info
            return (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, padding: '2px 0' }}>
                <Icon size={14} style={{ flex: '0 0 auto', marginTop: 3, color: C.muted }} />
                <span>{s.text}</span>
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
