/**
 * What a caption, date, place or hidden edit does to a photograph's detail,
 * worked out in the browser so it shows before the server answers (app#143,
 * lib/pendingEdits). The face edits are in lib/faceEdits.
 *
 * Each mirrors what the api writes, as far as the browser can know it, and is
 * harmless on a detail that already has the change. What it can't know — the
 * county and landmarks of a new place, say — arrives with the refetch.
 */

export function describe(detail, text) {
  return { ...detail, description: text }
}

/** `patch` is DateEditor's: { timestamp, precision }. The api marks it manual and sure. */
export function redate(detail, { timestamp, precision }) {
  return {
    ...detail,
    timestamp: {
      ...(typeof detail.timestamp === 'object' ? detail.timestamp : {}),
      value: timestamp, precision, source: 'manual', confidence: 'high',
    },
  }
}

/**
 * `patch` is LocationEditor's: { latitude, longitude, place_name }. The api
 * stores place_name as the city; the rest of the old place is dropped rather
 * than left describing somewhere else.
 */
export function relocate(detail, { latitude, longitude, place_name }) {
  return {
    ...detail,
    location: {
      ...detail.location,
      latitude, longitude,
      city: place_name || null, state: null, county: null,
      postal_code: null, altitude_m: null, landmarks: [],
    },
  }
}

export function setHidden(detail, hidden) {
  return { ...detail, hidden }
}
