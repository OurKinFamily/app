import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { thumbUrl } from '../lib/media'
import { Avatar } from '../ui/Avatar'
import { C } from '../ui/tokens'
import { Pill } from '../ui/admin/users/UserBits'
import { card } from '../ui/admin/users/userStyles'
import { SAMPLE_EDITS } from '../ui/admin/users/editsFixtures'

/**
 * Everything this person changed, newest first, in plain words — each one
 * linking to the thing it changed, each one undoable (Core Rule 2: every
 * change keeps its old value). Undo is a new change, not an erasure, so an
 * undone edit stays in the list, struck through.
 *
 * DESIGN ONLY: sample edits; Undo only flips local state.
 */
export function UserEdits() {
  const { user } = useOutletContext()
  // While designing, everyone borrows Patty's edits so the tab is never empty.
  const days = SAMPLE_EDITS[user.id] || SAMPLE_EDITS.u4
  const [undone, setUndone] = useState(() =>
    new Set(days.flatMap(d => d.items).filter(e => e.undone).map(e => e.id)))

  if (!days.length) {
    return <p style={{ color: C.muted, fontSize: 14 }}>{user.name.split(' ')[0]} hasn’t changed anything yet.</p>
  }
  return (
    <div style={{ maxWidth: 820 }}>
      {days.map(({ day, items }) => (
        <section key={day} style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 13, fontWeight: 500, color: C.muted, margin: '0 0 8px' }}>{day}</h2>
          <div style={{ ...card, overflow: 'hidden' }}>
            {items.map((e, i) => (
              <EditRow key={e.id} edit={e} first={!i} undone={undone.has(e.id)}
                       onUndo={() => setUndone(new Set(undone).add(e.id))} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function EditRow({ edit: e, first, undone, onUndo }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
                  borderTop: first ? 0 : `1px solid ${C.border}` }}>
      <Link to={e.target.to} style={{ flexShrink: 0, lineHeight: 0 }}>
        {e.target.kind === 'photo'
          ? <img src={thumbUrl(e.target.path)} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }} />
          : <span style={{ width: 52, display: 'grid', placeItems: 'center' }}><Avatar name={e.target.name} size={44} /></span>}
      </Link>
      <div style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45,
                    textDecoration: undone ? 'line-through' : 'none', color: undone ? C.muted : C.text }}>
        <Sentence e={e} />
        <div style={{ fontSize: 12.5, color: C.muted, textDecoration: 'none' }}>
          {e.when}{undone && ' · undone'}
        </div>
      </div>
      {!undone && <Pill onClick={onUndo}>{e.batch ? `Undo all ${e.batch}` : 'Undo'}</Pill>}
    </div>
  )
}

const link = { color: C.activeText, textDecoration: 'none', fontWeight: 500 }
const b = t => <b style={{ fontWeight: 500 }}>{t}</b>

/** The edit, said the way you'd say it out loud. */
function Sentence({ e }) {
  const thing = e.target.kind === 'photo'
    ? <Link to={e.target.to} style={link}>{e.batch ? `${e.batch} photos` : e.title}</Link>
    : <Link to={e.target.to} style={link}>{e.target.name}</Link>
  const person = e.person && <Link to={e.person.to} style={link}>{e.person.name}</Link>
  switch (e.verb) {
    case 'date': return <>Changed when {thing} was taken from {b(e.from)} to {b(e.to)}</>
    case 'place': return <>Set the place on {thing} {e.batch && <>like “{e.title}” </>}to {b(e.to)}</>
    case 'caption': return <>{e.from ? 'Rewrote' : 'Wrote'} the caption on {thing}: “{e.to}”</>
    case 'tag': return <>Tagged {person} in {thing}</>
    case 'untag': return <>Removed {person}’s tag from {thing}</>
    case 'fact': return <>Changed {thing}’s {e.field} from {b(e.from)} to {b(e.to)}</>
    default: return <>Changed {thing}</>
  }
}
