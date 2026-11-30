import { enqueue } from './pendingEdits'
import * as face from './faceEdits'
import * as detailEdit from './detailEdits'

/**
 * The lightbox's edit handlers — faces, caption, date, place, hidden — made
 * to show at once and save behind (app#143, lib/pendingEdits): the next face
 * can be named before the last one has been saved.
 *
 * Takes the page's own handlers and returns stand-ins under the same names
 * and signatures. Each stand-in returns as soon as the edit is queued. `send` is
 * the page's handler as it was at the click, so it still names this
 * photograph if the reader has moved on by the time its turn comes.
 *
 * A handler the page didn't pass stays undefined, so the button it drives
 * still doesn't appear.
 */
export function useOptimisticEdits(path, detail, {
  onAssignFace, onCreatePerson, onUnassignFace, onDismissFace, onRejectGuess,
  onDescribe, onRedate, onRelocate, onHide,
}) {
  const optimistic = (fn, apply, failure) => fn && ((...args) => {
    enqueue(path, { apply: d => apply(d, ...args), send: () => fn(...args), failure: failure(...args) })
  })
  const who = (f, person) => face.nameFor(detail, f.face_index, person) || 'that face'
  return {
    onAssignFace: optimistic(onAssignFace,
      (d, f, person) => face.tagFace(d, f.face_index, person),
      (f, person) => `Couldn't tag ${who(f, person)} — put back`),
    onCreatePerson: optimistic(onCreatePerson,
      (d, f, name) => face.tagFace(d, f.face_index, { name }),
      (f, name) => `Couldn't add ${name} — put back`),
    onUnassignFace: optimistic(onUnassignFace,
      (d, p) => face.untagFace(d, p.face_index, p.id),
      p => `Couldn't take ${p.known_as || p.name || 'that name'} off — put back`),
    onDismissFace: optimistic(onDismissFace,
      (d, f, bringBack) => face.dismissFace(d, f.face_index, bringBack),
      (f, bringBack) => (bringBack ? "Couldn't bring that face back" : "Couldn't dismiss that face — put back")),
    onRejectGuess: optimistic(onRejectGuess,
      (d, f, personId) => face.rejectGuess(d, f.face_index, personId),
      (f, personId) => `Couldn't record that it isn't ${who(f, { id: personId })} — put back`),
    onDescribe: optimistic(onDescribe,
      (d, item, text) => detailEdit.describe(d, text),
      () => "Couldn't save the description — put back"),
    onRedate: optimistic(onRedate,
      (d, item, patch) => detailEdit.redate(d, patch),
      () => "Couldn't change the date — put back"),
    onRelocate: optimistic(onRelocate,
      (d, item, patch) => detailEdit.relocate(d, patch),
      (item, patch) => `Couldn't move it to ${patch.place_name || 'that place'} — put back`),
    onHide: optimistic(onHide,
      (d, item, hidden) => detailEdit.setHidden(d, hidden),
      (item, hidden) => (hidden ? "Couldn't hide it — put back" : "Couldn't unhide it — put back")),
  }
}
