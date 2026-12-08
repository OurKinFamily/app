import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { thumbUrl } from '../lib/media'
import { Avatar } from '../ui/Avatar'
import { Album as AlbumIcon, Users2 as CircleIcon } from 'lucide-react'
import { C } from '../ui/tokens'
import { Pill } from '../ui/admin/users/UserBits'
import { card } from '../ui/admin/users/userStyles'
import { changesBy, undoBatch, undoChange } from '../lib/changes'
import { describeValue, groupChanges, timeLabel } from '../lib/describeChange'

/**
 * Everything this person changed, newest first, in plain words — each linking
 * to the photo it changed, each undoable (Core Rule 2). Undo is a new change,
 * not an erasure: the undone edit stays in the list, struck through, and the
 * undo appears above it as its own line. A bulk edit is one row, "Undo all N".
 *
 * From the change log (api app/routers/changes.py). Today: a photo's date,
 * place and caption; faces, people and albums join as they're wired.
 */
export function UserEdits() {
  const { user } = useOutletContext()
  const [days, setDays] = useState(null)
  const [error, setError] = useState(null)
  const first = user.name.split(' ')[0]

  const load = useCallback(() => {
    changesBy(user.id).then(c => setDays(groupChanges(c))).catch(e => setError(e.message))
  }, [user.id])
  useEffect(load, [load])

  if (error) return <p style={{ color: C.muted, fontSize: 14 }}>{error}</p>
  if (!days) return null
  if (!days.length) {
    return <p style={{ color: C.muted, fontSize: 14 }}>{first} hasn’t changed anything yet.</p>
  }
  return (
    <div style={{ maxWidth: 820 }}>
      {days.map(({ day, items }) => (
        <section key={day} style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 13, fontWeight: 500, color: C.muted, margin: '0 0 8px' }}>{day}</h2>
          <div style={{ ...card, overflow: 'hidden' }}>
            {items.map((c, i) => <EditRow key={c.id} change={c} first={!i} onDone={load} />)}
          </div>
        </section>
      ))}
    </div>
  )
}

function EditRow({ change: c, first, onDone }) {
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)
  const count = c.members.length
  const undone = c.members.every(m => m.undone_by)
  const canUndo = c.members.some(m => m.can_undo)

  async function undo() {
    setBusy(true)
    setProblem(null)
    try {
      if (count > 1) {
        const r = await undoBatch(c.batch_id)
        if (r.skipped.length) {
          setProblem(`${r.skipped.length} of ${count} had been changed again since, so they were left as they are.`)
        }
      } else {
        await undoChange(c.id)
      }
      onDone()
    } catch (e) {
      setProblem(e.newer
        ? `${e.message} ${e.newer.by_name || 'Someone'} changed it to ${describeValue(c.field, e.newer.after)}.`
        : e.message)
    } finally {
      setBusy(false)
    }
  }

  const isPerson = c.thing_type === 'person'
  const isAlbum = c.thing_type === 'album'
  const isCircle = c.thing_type === 'circle'
  // A person's change links to their page, an album's to the album, a photo's to the photo.
  const photo = isPerson ? `/people/${c.thing_id}` : isAlbum ? `/albums/${c.thing_id}`
    : isCircle ? `/circles/${c.thing_id}` : `/photo/${c.thing_id}`
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
                  borderTop: first ? 0 : `1px solid ${C.border}`,
                  // An undone edit is history, not news: faded as well as struck through.
                  opacity: undone ? 0.5 : 1 }}>
      <Link to={photo} style={{ flexShrink: 0, lineHeight: 0 }}>
        {isAlbum || isCircle
          ? <span style={{ width: 52, height: 52, display: 'grid', placeItems: 'center', borderRadius: 8,
                           background: C.surface, color: C.muted }}>{isCircle ? <CircleIcon size={22} /> : <AlbumIcon size={22} />}</span>
          : isPerson
          ? <span style={{ width: 52, display: 'grid', placeItems: 'center' }}><Avatar name={c.after?.name || c.before?.name || '?'} size={44} /></span>
          : <img src={thumbUrl(c.thing_id)} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }} />}
      </Link>
      <div style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45 }}>
        <div style={{ color: undone ? C.muted : C.text }}>
          <FieldChip field={c.field} />
          <span style={{ textDecoration: undone ? 'line-through' : 'none' }}>
            <Sentence c={c} count={count} to={photo} />
          </span>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted }}>
          {timeLabel(new Date(c.created_at))}{undone && ' · undone'}
        </div>
        {problem && <div role="alert" style={{ fontSize: 13, color: '#b3261e', marginTop: 4 }}>{problem}</div>}
      </div>
      {!undone && canUndo && (
        <Pill onClick={undo} disabled={busy}>{count > 1 ? `Undo all ${count}` : 'Undo'}</Pill>
      )}
    </div>
  )
}

// What kind of change, at a glance — the change log's `field`. Soft tints
// with a darker text of the same hue, so the label stays readable.
const FIELDS = {
  date: { label: 'Date', bg: '#e8f0fe', fg: '#174ea6' },       // blue
  place: { label: 'Place', bg: '#e6f4ea', fg: '#137333' },     // green
  caption: { label: 'Caption', bg: '#fef7e0', fg: '#8a5300' }, // amber
  image: { label: 'Picture', bg: '#f3e8fd', fg: '#7627bb' },    // purple
  tag: { label: 'Tag', bg: '#e4f7fb', fg: '#00727f' },          // teal
  hidden: { label: 'Hidden', bg: '#eceff1', fg: '#455a64' },    // slate
  heritage: { label: 'Heritage', bg: '#efebe9', fg: '#5d4037' },  // sepia
  face: { label: 'Face', bg: '#fce4ec', fg: '#ad1457' },         // pink
  person: { label: 'Person', bg: '#e8eaf6', fg: '#3949ab' },     // indigo
  album: { label: 'Album', bg: '#fff3e0', fg: '#b45309' },       // orange
  circle: { label: 'Circle', bg: '#e0f2f1', fg: '#00695c' },     // teal-green
}
const OTHER = { bg: C.surface, fg: C.muted }

function FieldChip({ field }) {
  const f = FIELDS[field] || { ...OTHER, label: field }
  return (
    <span style={{
      display: 'inline-block', marginRight: 8, padding: '1px 8px', borderRadius: 10,
      fontSize: 11.5, fontWeight: 500, lineHeight: '18px', verticalAlign: 1,
      background: f.bg, color: f.fg,
    }}>
      {f.label}
    </span>
  )
}

const link = { color: C.activeText, textDecoration: 'none', fontWeight: 500 }
const b = t => <b style={{ fontWeight: 500 }}>{t}</b>

// Picture edits (crop, light, repair…) are undone together with "Use the
// original" in the lightbox, so they read as plain facts with no Undo here.
const PICTURE_VERBS = {
  rotate: 'Rotated', crop: 'Cropped', tone: 'Adjusted the light on',
  repair: 'Repaired scratches and dust on', original: 'Put back the original of',
  delete: 'Deleted', undelete: 'Restored from the trash',
}

/** The change, said the way you'd say it out loud. */
function Sentence({ c, count = 1, to }) {
  const thing = <Link to={to} style={link}>{count > 1 ? `${count} photos` : 'a photo'}</Link>
  const from = describeValue(c.field, c.before)
  const now = describeValue(c.field, c.after)
  if (c.field === 'circle') {
    const circle = <Link to={to} style={link}>{c.after?.name || 'a circle'}</Link>
    const who = b(c.after?.target_name || 'someone')
    switch (c.after?.action) {
      case 'create': return <>Started the circle {circle}</>
      case 'edit': return <>Edited the circle {circle}</>
      case 'add_member': return <>Added {who} to {circle}</>
      case 'remove_member': return <>Took {who} out of {circle}</>
      case 'delete': return <>Deleted the circle {b(c.after?.name || '')}</>
      case 'undo': return <>Undid a change to the circle {circle}</>
      default: return <>Changed the circle {circle}</>
    }
  }
  if (c.field === 'album') {
    const album = <Link to={to} style={link}>{c.after?.name || 'an album'}</Link>
    const n = c.after?.count || 1
    switch (c.after?.action) {
      case 'create': return <>Made the album {album}</>
      case 'edit': return <>Edited the album {album}</>
      case 'add_photos': return <>Added {n === 1 ? 'a photo' : `${n} photos`} to {album}</>
      case 'remove_photos': return <>Removed {n === 1 ? 'a photo' : `${n} photos`} from {album}</>
      case 'delete': return <>Deleted the album {b(c.after?.name || '')}</>
      case 'undo': return <>Undid a change to the album {album}</>
      default: return <>Changed the album {album}</>
    }
  }
  if (c.field === 'person') {
    const who = <Link to={to} style={link}>{c.after?.name || 'someone'}</Link>
    const other = b(c.after?.target_name || 'someone')
    const as = { spouse: 'spouse', child: 'child', parent: 'parent', sibling: 'sibling' }[c.after?.rel_type] || 'relative'
    switch (c.after?.action) {
      case 'add': return <>Added {who} to the tree</>
      case 'facts': return <>Edited {who}’s details</>
      case 'relate': return <>Added {other} as {who}’s {as}</>
      case 'unrelate': return <>Removed {other} as {who}’s {as}</>
      case 'connect': return <>Connected {who} with {other}</>
      case 'disconnect': return <>Removed {who}’s connection with {other}</>
      case 'biography': return <>Rewrote {who}’s biography</>
      case 'fact_add': return <>Added “{c.after?.value}” to {who}’s life details</>
      case 'fact_edit': return <>Edited “{c.after?.value}” in {who}’s life details</>
      case 'fact_delete': return <>Removed “{c.after?.value}” from {who}’s life details</>
      case 'portrait': return <>Chose a new portrait for {who}</>
      case 'cover': return <>Chose a new cover photo for {who}</>
      case 'signature': return <>Set {who}’s signature</>
      case 'in_photo': return <>Marked {who} as in a photo</>
      case 'undo': return <>Undid a change to {who}</>
      default: return <>Changed {who}</>
    }
  }
  if (c.field === 'face') {
    const who = b(c.after?.name || 'someone')
    switch (c.after?.action) {
      case 'tag': return <>Tagged {who} in {thing}</>
      case 'confirm': return <>Said yes, that’s {who}, in {thing}</>
      case 'untag': return <>Removed {who}’s tag from {thing}</>
      case 'reject': return <>Said that’s not {who} in {thing}</>
      case 'unreject': return <>Took back “not {who}” in {thing}</>
      case 'dismiss': return <>Dismissed a face in {thing}</>
      case 'undismiss': return <>Brought back a face in {thing}</>
      default: return <>Changed a face in {thing}</>
    }
  }
  if (c.field === 'hidden') {
    return c.after?.hidden
      ? <>{c.undoes ? 'Undid a change, hiding' : 'Hid'} {thing} from the gallery</>
      : <>{c.undoes ? 'Undid a change, bringing' : 'Brought'} {thing} back into the gallery</>
  }
  if (c.field === 'heritage') {
    return c.after?.heritage
      ? <>{c.undoes ? 'Undid a change, marking' : 'Marked'} {thing} as a heritage photo</>
      : <>{c.undoes ? 'Undid a change, so' : 'Said'} {thing} {c.undoes ? 'is no longer' : 'isn’t'} a heritage photo</>
  }
  if (c.undoes) {
    return <>Undid a change, putting the {c.field === 'caption' ? 'caption' : c.field} on {thing} back to {b(now || 'nothing')}</>
  }
  switch (c.field) {
    case 'image': return <>{PICTURE_VERBS[c.after?.action] || 'Edited'} {thing}</>
    case 'tag': return c.before
      ? <>Cropped {b(c.before.name || 'someone')} out of {thing}, so their tag came off</>
      : <>Put {b(c.after?.name || 'someone')}’s tag back on {thing}, with the original</>
    case 'date': return <>Changed when {thing} was taken from {b(from)} to {b(now)}</>
    case 'place': return <>Changed where {thing} was taken from {b(from)} to {b(now)}</>
    case 'caption': return now
      ? <>{from ? 'Rewrote' : 'Wrote'} the caption on {thing}: “{now}”</>
      : <>Removed the caption from {thing}</>
    default: return <>Changed {thing}</>
  }
}
