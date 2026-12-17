/**
 * What a face edit does to a photograph's detail, worked out in the browser so
 * it can be shown before the server answers (app#143, lib/pendingEdits).
 *
 * Each takes the detail from /gallery/detail and returns a new one. Each is
 * harmless on a detail that already has the change — a saved edit stays
 * applied until the refetch replaces it, and then briefly overlaps it.
 *
 * Only what the browser already knows. A new tag has the name and the face's
 * crop; the age under it and a link to their page arrive with the refetch.
 */

const at = (list, fi) => (list || []).find(f => f.face_index === fi)
const without = (list, fi) => (list || []).filter(f => f.face_index !== fi)

/** The name a tag will show: the person's own, else the guess it confirms. */
export function nameFor(detail, faceIndex, person) {
  if (person?.known_as || person?.name) return person.known_as || person.name
  const s = at(detail?.unidentified, faceIndex)?.suggestion
  return s && (!person?.id || s.person_id === person.id) ? s.name : null
}

export function tagFace(detail, faceIndex, person) {
  const named = at(detail.people, faceIndex)
  if (named && person.id && named.id === person.id) return detail
  const face = at(detail.unidentified, faceIndex) || at(detail.dismissed, faceIndex) || named || {}
  return {
    ...detail,
    unidentified: without(detail.unidentified, faceIndex),
    dismissed: without(detail.dismissed, faceIndex),
    people: [...without(detail.people, faceIndex), {
      face_index: faceIndex,
      bbox: face.bbox,
      crop_url: face.crop_url,
      id: person.id,
      name: nameFor(detail, faceIndex, person),
      known_as: person.known_as,
      birth_date: person.birth_date,
      pending: true,
    }],
  }
}

export function untagFace(detail, faceIndex, personId) {
  // A tag on the whole photo: there is no face to put back among the unnamed.
  if (faceIndex == null) {
    const people = (detail.people || []).filter(p => p.id !== personId || p.face_index != null)
    return people.length === (detail.people || []).length ? detail : { ...detail, people }
  }
  const named = at(detail.people, faceIndex)
  if (!named || named.id !== personId) return detail
  return {
    ...detail,
    people: without(detail.people, faceIndex),
    unidentified: [...without(detail.unidentified, faceIndex),
      { face_index: faceIndex, bbox: named.bbox, crop_url: named.crop_url }],
  }
}

export function dismissFace(detail, faceIndex, bringBack = false) {
  const [from, to] = bringBack ? ['dismissed', 'unidentified'] : ['unidentified', 'dismissed']
  const face = at(detail[from], faceIndex)
  if (!face) return detail
  return {
    ...detail,
    [from]: without(detail[from], faceIndex),
    [to]: [...without(detail[to], faceIndex), face],
  }
}

/** "Not her": the guess goes; the face stays unnamed. */
export function rejectGuess(detail, faceIndex, personId) {
  const face = at(detail.unidentified, faceIndex)
  if (face?.suggestion?.person_id !== personId) return detail
  return {
    ...detail,
    unidentified: detail.unidentified.map(f => (
      f.face_index === faceIndex ? { ...f, suggestion: null } : f
    )),
  }
}
