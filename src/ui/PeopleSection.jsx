import { useState } from 'react'
import { Pencil, X } from 'lucide-react'
import { SectionLabel, Face } from './InfoPanelParts'
import { Link } from 'react-router-dom'
import { C } from './tokens'
import { mediaUrl } from '../lib/media'
import { ageAt } from './ageAt'
import { FaceAssigner } from './FaceAssigner'
import { FaceGuess } from './FaceGuess'
import { groupPeopleRows } from '../lib/groupFaces'
import { ConfirmPopover } from './ConfirmPopover'

/**
 * Who is in the photograph, and who still needs a name.
 *
 * Both lists always show. A family archive is never fully tagged, and hiding
 * the remaining work is how it stays untagged.
 */
export function PeopleSection({
  detail: d, takenAt, hovered, onHover, canEdit, onUnassignFace,
  onAssignFace, onCreatePerson, onDismissFace, onRejectGuess, naming, onNaming,
  // One permission per button (decided 2026-11-29). canEdit = may name faces.
  may = {},
}) {
  const [dismissing, setDismissing] = useState(null)
  // Badges appear on the face you are pointing at, not on every face at once —
  // a row of crops each wearing two buttons is a control panel, not a set of
  // faces. Focus counts too, or a keyboard user never sees them.
  const [activeFace, setActiveFace] = useState(null)
  // The person whose row is pointed at. Not `hovered`, which is a face: somebody
  // tagged on the whole photo has none, and their × has to show too.
  const [activeRow, setActiveRow] = useState(null)
  // One row per person, not per face. Video faces come from eight sampled
  // frames, so the same person recurs in one file and the raw list read
  // "Cayce, Cayce" against a single clip.
  const rows = groupPeopleRows(d.people)
  return (
    <>
      <SectionLabel>People</SectionLabel>
      {rows.length ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {/* Rows, so full names fit and the ages line up down the column.
              Unnamed faces below stay a wrapped grid. */}
          {rows.map(p => (
            <div
              key={p.id || p.name}
              onMouseEnter={() => { onHover?.(p.face_index ?? null); setActiveRow(p.id || p.name) }}
              onMouseLeave={() => { onHover?.(null); setActiveRow(null) }}
              style={{
                borderRadius: 6, padding: '2px 4px',
                background: p.face_indexes.includes(hovered) || activeRow === (p.id || p.name) ? C.hover : 'transparent',
              }}
            >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              // A person's page needs CAN_VIEW_PEOPLE, and the person must be
              // in the viewer's scope (`linkable: false` from the api) —
              // otherwise the name is just a name, not a link to a page that
              // would refuse them.
              to={p.id && may.seePeople !== false && p.linkable !== false ? `/people/${p.id}` : '#'}
              // The face in front of you is one moment of a person; the page
              // behind the name is the rest of them. Not wrapping the crop
              // too: clicking a face means "who is this", which the pencil
              // already answers.
              onClick={e => { if (!p.id || may.seePeople === false || p.linkable === false) e.preventDefault() }}
              // flex 1 so the name takes the row and the × is pushed to the
              // far edge, well away from what you are actually aiming at.
              style={{
                flex: 1, minWidth: 0,
                textDecoration: 'none', color: 'inherit', display: 'block',
              }}
            >
            <Face
              key={p.id || p.name}
              // The API returns crop_url ready to use but `avatar` as a bare
              // path, which the browser resolves against the PAGE url — so
              // falling back to it raw asked for the page and 404'd.
              src={p.crop_url || (p.avatar ? mediaUrl(p.avatar) : null)}
              // The whole name now there is room for it beside the crop.
              // A family archive's whole point is that it is the right person,
              // and "Amelia Rose Young" cut to "Amelia" is a different one.
              name={p.known_as || p.name}
              sub={ageAt(p.birth_date, takenAt)}
              row
            />
            </Link>

            {/* Taking a name off. Not a deletion — the face goes back to the
                unassigned faces below, ready to be given the right name. */}
            {may.untag?.(p) && onUnassignFace && p.id && (
              <button
                type="button"
                onClick={() => [...p.face_indexes, ...(p.whole ? [null] : [])].forEach(
                  fi => onUnassignFace({ ...p, face_index: fi }),
                )}
                onFocus={() => setActiveRow(p.id)}
                onBlur={() => setActiveRow(null)}
                aria-label={`Not ${p.known_as || p.name}`}
                title={p.face_indexes.length
                  ? `Not ${p.known_as || p.name} — put this face back`
                  : `Take ${p.known_as || p.name} off this photo`}
                style={{
                  display: 'grid', placeItems: 'center', width: 24, height: 24,
                  flex: '0 0 auto', border: 0, borderRadius: '50%',
                  background: 'transparent', color: C.muted, cursor: 'pointer',
                  opacity: activeRow === p.id || p.face_indexes.includes(hovered) ? 1 : 0,
                  transition: 'opacity 90ms ease',
                }}
              >
                <X size={14} />
              </button>
            )}
            </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 11.5, color: C.muted }}>Nobody tagged yet</div>
      )}

      {/* Both sections show, always. A family archive is never fully tagged,
          and hiding the remaining work is how it stays untagged. */}
      {/* No heading and no count: they sit with the named faces because they
          ARE the same thing, just not answered yet. The pencil is the
          invitation — an unnamed face is a question, not a category. */}
      {d.unidentified?.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {d.unidentified.map(f => (
            <button
              key={f.face_index}
              type="button"
              disabled={!canEdit}
              onClick={() => { setDismissing(null); onNaming?.(f) }}
              onMouseEnter={() => { onHover?.(f.face_index); setActiveFace(f.face_index) }}
              onMouseLeave={() => { onHover?.(null); setActiveFace(null) }}
              onFocus={() => setActiveFace(f.face_index)}
              onBlur={() => setActiveFace(null)}
              aria-label="Name this face"
              style={{
                border: 0, padding: 0, background: 'transparent',
                cursor: canEdit ? 'pointer' : 'default',
                position: 'relative', borderRadius: 6,
                outline: hovered === f.face_index ? '2px solid rgba(0,0,0,.35)' : 'none',
                outlineOffset: 2,
              }}
            >
              <Face src={f.crop_url} dim />
              {/* Dismiss, top-left, mirroring the name affordance top-right.
                  A family archive is full of strangers in the background, and
                  every one of them otherwise sits in the tagging queue for
                  ever, making the real work look endless. */}
              {may.dismiss && activeFace === f.face_index && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="Dismiss this face"
                  onClick={e => {
                    e.stopPropagation()
                    // Only one question at a time: naming and dismissing are
                    // opposite answers to the same face.
                    onNaming?.(null)
                    setDismissing(f)
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault(); e.stopPropagation()
                      onNaming?.(null); setDismissing(f)
                    }
                  }}
                  style={{
                    position: 'absolute', top: -3, left: -3, zIndex: 2,
                    display: 'grid', placeItems: 'center',
                    width: 17, height: 17, borderRadius: '50%',
                    background: C.muted, color: '#fff', cursor: 'pointer',
                    boxShadow: `0 0 0 2px ${C.bg}`,
                  }}
                >
                  <X size={9} />
                </span>
              )}
              {activeFace === f.face_index && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute', top: -3, right: -3,
                  display: 'grid', placeItems: 'center',
                  width: 17, height: 17, borderRadius: '50%',
                  background: C.activeText, color: '#fff',
                  boxShadow: `0 0 0 2px ${C.bg}`,
                }}
              >
                <Pencil size={9} />
              </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Faces dismissed in an earlier pass. Folded away by default — the
          point of dismissing a stranger is not to see them again — but
          reachable, because a dismissal is also written for every face left
          un-ticked while assigning somebody else. On a person-specific sweep
          that means "not David" rather than "nobody", and it buried real
          people in photographs they are plainly in. */}
      {/* Faces dismissed in an earlier pass, shown inline and muted rather
          than folded away.
          
          Folding them was the first attempt, on the reasoning that the point
          of dismissing a stranger is not to see them again. But most of these
          are not strangers: a dismissal is written for every face left
          un-ticked while assigning somebody else, which on a person-specific
          sweep means "not David" rather than "nobody". 57% of them
          contradicted an actual assignment outright. Until that pile is
          trustworthy, a dismissed face hidden behind a click is just a person
          who stays unnamed — which is how Henry sat unnameable in a
          photograph he is plainly in. */}
      {d.dismissed?.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {d.dismissed.map(f => (
            <button
              key={f.face_index}
              type="button"
              disabled={!canEdit}
              onClick={() => { setDismissing(null); onNaming?.(f) }}
              onMouseEnter={() => onHover?.(f.face_index)}
              onMouseLeave={() => onHover?.(null)}
              aria-label="Name this dismissed face"
              title="Dismissed earlier — click to name them anyway"
              style={{
                border: 0, padding: 0, background: 'transparent',
                cursor: canEdit ? 'pointer' : 'default',
                position: 'relative', borderRadius: 6,
                // Half-strength so it reads as already-answered next to the
                // faces still asking, without disappearing.
                opacity: 0.45,
                outline: hovered === f.face_index ? '2px solid rgba(0,0,0,.35)' : 'none',
                outlineOffset: 2,
              }}
            >
              <Face src={f.crop_url} dim />
              {/* Bring a dismissed face back into the "still to name" pile. */}
              {may.dismiss && hovered === f.face_index && (
                <span role="button" tabIndex={0} aria-label="Bring this face back"
                  title="Dismissed earlier — bring it back"
                  onClick={e => { e.stopPropagation(); onDismissFace?.(f, true) }}
                  style={{ position: 'absolute', top: -6, left: -6, width: 18, height: 18, borderRadius: '50%',
                           display: 'grid', placeItems: 'center', background: C.bg, color: C.text,
                           border: `1px solid ${C.border}`, fontSize: 11, cursor: 'pointer' }}>↩</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Under the faces: a guess is only worth answering once you have seen
          the crop it is about. Seeing it, saying yes and saying no are each
          their own permission; yes is checked by the api to be the guess. */}
      {may.seeGuesses && (
        <FaceGuess
          // Which photograph these questions belong to: the component stays
          // mounted while you page through with the chevrons.
          path={d.path}
          guesses={d.unidentified}
          // A grouped question covers every frame of that person in this
          // file. One at a time rather than all at once: a bulk of parallel
          // assigns has stampeded the Neo4j pool before.
          onConfirm={may.confirm ? async (g, personId) => {
            for (const fi of g.face_indexes) {
              await onAssignFace?.({ face_index: fi }, { id: personId }, { viaGuess: true })
            }
          } : undefined}
          onReject={may.reject ? async (g, personId) => {
            for (const fi of g.face_indexes) {
              await onRejectGuess?.({ face_index: fi }, personId)
            }
          } : undefined}
        />
      )}

      {/* Opens under the faces rather than in a dialog: you are still looking
          at the photograph, which is the only thing that tells you who it is. */}
      {dismissing && (
        <div style={{ position: 'relative' }}>
          <ConfirmPopover
            message="Dismiss this face?"
            detail="It stops being offered for tagging. Nothing is deleted, and it can be brought back."
            confirmLabel="Yes, dismiss"
            onCancel={() => setDismissing(null)}
            onConfirm={async () => {
              await onDismissFace?.(dismissing)
              setDismissing(null)
            }}
          />
        </div>
      )}

      {naming && (
        <FaceAssigner
          onOutside={() => onNaming?.(null)}
          face={naming}
          onClose={() => onNaming?.(null)}
          onAssign={async person => {
            await onAssignFace?.(naming, person)
            onNaming?.(null)
          }}
          onCreate={async name => {
            await onCreatePerson?.(naming, name)
            onNaming?.(null)
          }}
        />
      )}

    </>
  )
}
