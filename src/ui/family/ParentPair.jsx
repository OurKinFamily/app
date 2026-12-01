import { Choices } from '../Field'
import { displayName } from '../../lib/people'
import { PersonChooser } from './PersonChooser'
import { Q } from './RelationQuestions'
import { C } from '../tokens'

/**
 * Both parents at once, for somebody with none recorded yet (Stephen,
 * 2026-11-30). Adding one and then the other left them as two strangers who
 * happened to share a child; asking for the pair lets the marriage be asked
 * too. Either may be left blank — often only one is known.
 *
 * The slot says mother or father, so there's no separate sex question; a new
 * parent gets their own small optional "about them" row.
 */
export function ParentPair({ person, a, set }) {
  const both = a.mother && a.father
  return (
    <>
      <Parent label="Mother" who={a.mother} facts={a.motherFacts}
        onWho={mother => set({ mother })} onFacts={motherFacts => set({ motherFacts })}
        exclude={[person.id, a.father?.id].filter(Boolean)} />
      <Parent label="Father" who={a.father} facts={a.fatherFacts}
        onWho={father => set({ father })} onFacts={fatherFacts => set({ fatherFacts })}
        exclude={[person.id, a.mother?.id].filter(Boolean)} />

      {both && (
        <Q label={`Were ${name(a.mother)} and ${name(a.father)} married?`}>
          <Choices
            options={[
              { value: 'married', label: 'Married' },
              { value: 'ended', label: 'Divorced' },
              { value: 'no', label: 'No' },
              { value: 'unsure', label: 'Not sure' },
            ]}
            value={a.parentsMarried || 'married'}
            onChange={v => set({ parentsMarried: v })}
          />
        </Q>
      )}
    </>
  )
}

const name = p => (p?.isNew ? p.name.trim() || 'them' : displayName(p))

function Parent({ label, who, facts = {}, onWho, onFacts, exclude }) {
  const f = { living: 'yes', born: '', died: '', ...facts }
  return (
    <Q label={<>{label} <span style={{ opacity: 0.7 }}>· optional</span></>}>
      <PersonChooser value={who} onChange={onWho} exclude={exclude} placeholder={`Search for their ${label.toLowerCase()}…`} />
      {who?.isNew && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 200px' }}>
            <Choices
              options={[{ value: 'yes', label: 'Living' }, { value: 'no', label: 'Passed' }, { value: 'unsure', label: 'Not sure' }]}
              value={f.living}
              onChange={living => onFacts({ ...f, living })}
            />
          </div>
          <input value={f.born} onChange={e => onFacts({ ...f, born: e.target.value })} placeholder="Born" style={small} />
          {f.living === 'no' && (
            <input value={f.died} onChange={e => onFacts({ ...f, died: e.target.value })} placeholder="Passed" style={small} />
          )}
        </div>
      )}
      <div style={{ height: 14 }} />
    </Q>
  )
}

const small = {
  width: 92, height: 34, padding: '0 10px', boxSizing: 'border-box', marginBottom: 14,
  border: `1px solid ${C.border}`, borderRadius: 9, font: 'inherit', fontSize: 13, color: C.text, background: C.bg,
}
