/**
 * The gallery's filter state, and how it becomes a query string.
 *
 * Kept apart from the panel that draws it because three things need to agree
 * on it: the panel, the items fetch, and the counts fetch. The virtualised
 * grid sizes itself from counts and then asks for items; if the two are built
 * from different filters the layout reserves space that never fills.
 */

/**
 * Everything off. `confidence: 'all'` is the important one — until
 * 2026-11-22 the gallery defaulted to high-confidence only, which hid 26,900
 * photographs (14.7% of the archive) that were in the graph and on disk the
 * whole time.
 */
export const NO_FILTERS = {
  confidence: 'all',     // all | high | medium | low
  confidenceExact: false, // false = "and better", true = only that level
  mediaType: 'all',      // all | photo | video
  gps: 'both',           // both | has | none
  faces: 'any',          // any | unassigned
  camera: '',            // exact camera_model
  hidden: 'hide',        // hide | show | only — needs CAN_VIEW_HIDDEN_PHOTOS
  city: '',              // a town — set from the header search
  state: '',             // two letters, "TX"; alone, a whole state
  people: [],            // person ids; photos with ALL of them in
  spot: '',              // a hand-tagged spot, "Sandown house"
  circle: '',            // a circle's id; photos with ANY of its members
  place: '',             // a named place's id (Didi's house) — photos AT it
  dateFrom: '',          // YYYY-MM-DD, included; '' = open
  dateTo: '',            // YYYY-MM-DD, included; '' = open
}

export const CONFIDENCE_CHOICES = [
  { value: 'all', label: 'Any' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

/** How many filters are doing something — for the badge on the button. */
export function activeCount(f) {
  return Object.keys(NO_FILTERS).filter(k => {
    // The exact/and-better switch is a modifier, not a filter of its own: on
    // its own it narrows nothing, so counting it would show "1 active" for a
    // gallery showing everything.
    if (k === 'confidenceExact') return false
    // A town and its state are one place, not two filters.
    if (k === 'state' && f.city) return false
    // A date range is one filter, however many ends it has.
    if (k === 'dateTo' && f.dateFrom) return false
    if (k === 'people') return f.people.length > 0
    return f[k] !== NO_FILTERS[k]
  }).length
}

/**
 * Filters -> query string, merged onto whatever the page already carries.
 *
 * `base` is the view's own identity (Favourites adds `favorites=true`), and it
 * wins: a filter cannot widen a view past what it is.
 */
export function toQuery(f, base = '') {
  const q = new URLSearchParams(base)

  if (f.confidence !== 'all') {
    // Two different questions, and the api takes them as two parameters.
    // "medium and better" is for browsing; "exactly medium" is how you find
    // what still needs a date.
    if (f.confidenceExact) q.set('confidence', f.confidence)
    else q.set('min_confidence', f.confidence)
  }
  if (f.mediaType !== 'all') q.set('media_type', f.mediaType)
  if (f.gps !== 'both') q.set('gps', f.gps)
  if (f.faces === 'unassigned') q.set('unassigned_faces', 'true')
  if (f.camera) q.set('camera_model', f.camera)
  if (f.city) q.set('city', f.city)
  if (f.state) q.set('state', f.state)
  if (f.people?.length) q.set('person_ids', f.people.join(','))
  if (f.spot) q.set('spot', f.spot)
  if (f.circle) q.set('circle_id', f.circle)
  if (f.place) q.set('place', f.place)
  if (f.dateFrom) q.set('date_from', f.dateFrom)
  if (f.dateTo) q.set('date_to', f.dateTo)
  if (f.hidden === 'show') q.set('include_hidden', 'true')
  if (f.hidden === 'only') q.set('only_hidden', 'true')

  return q.toString()
}

const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback)
const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '')

/**
 * Query string -> filters: the inverse of toQuery, so the address can carry
 * them. A gallery link then opens with its filters on, and a refresh keeps
 * them. Anything unknown or malformed reads as "off".
 */
export function fromQuery(search) {
  const q = new URLSearchParams(search)
  const exact = q.get('confidence')
  const levels = ['high', 'medium', 'low']
  return {
    ...NO_FILTERS,
    confidence: pick(exact || q.get('min_confidence'), levels, 'all'),
    confidenceExact: levels.includes(exact),
    mediaType: pick(q.get('media_type'), ['photo', 'video'], 'all'),
    gps: pick(q.get('gps'), ['has', 'none'], 'both'),
    faces: q.get('unassigned_faces') === 'true' ? 'unassigned' : 'any',
    camera: q.get('camera_model') || '',
    hidden: q.get('only_hidden') === 'true' ? 'only' : q.get('include_hidden') === 'true' ? 'show' : 'hide',
    city: q.get('city') || '',
    state: q.get('state') || '',
    people: (q.get('person_ids') || '').split(',').filter(Boolean),
    spot: q.get('spot') || '',
    circle: q.get('circle_id') || '',
    place: q.get('place') || '',
    dateFrom: day(q.get('date_from')),
    dateTo: day(q.get('date_to')),
  }
}
