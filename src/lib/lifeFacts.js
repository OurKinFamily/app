/**
 * Life facts — dated, sourced details about a person: work, homes, service,
 * schooling, arrival, faith, appearance (api: app/routers/facts.py).
 *
 * The labels are what a family member would say out loud, not the database
 * type: "Work", not "occupation"; "How they passed", not "cause_of_death".
 * GROUPS fixes the order they read in on the page.
 */
const BASE = '/api/people'

export const GROUPS = [
  ['occupation', 'Work'],
  ['residence', 'Homes'],
  ['education', 'Schooling'],
  ['military', 'Service'],
  ['immigration', 'Arrival'],
  ['naturalization', 'Became citizen'],
  ['heritage', 'Roots'],
  ['language', 'Languages'],
  ['religion', 'Faith'],
  ['organization', 'Belonged to'],
  ['physical', 'Appearance'],
  ['cause_of_death', 'How they passed'],
  ['other', 'Other'],
]

export const labelFor = type => (GROUPS.find(([t]) => t === type) || [null, 'Other'])[1]

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

/** A fact's date the way it would be said, honest about how well it's known. */
export function factDate(date, precision) {
  if (!date) return null
  const [y, m, d] = String(date).split('-')
  if (precision === 'decade') return `${y.slice(0, 3)}0s`
  if (precision === 'year' || !m) return y
  if (precision === 'month' || !d) return `${MONTHS[Number(m) - 1]} ${y}`
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`
}

/** "1917", "1910 – 1920", "from 1939", or null. */
export function factWhen(f) {
  const a = factDate(f.date, f.date_precision)
  const b = factDate(f.end_date, f.end_date_precision)
  if (a && b) return `${a} – ${b}`
  if (b) return `until ${b}`
  return a
}

/** Facts grouped in page order, empty groups dropped. */
export function groupFacts(facts) {
  return GROUPS
    .map(([type, label]) => [type, label, facts.filter(f => f.type === type)])
    .filter(([, , list]) => list.length)
}

async function call(url, init) {
  const res = await fetch(url, init)
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.')
  return data
}

const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const getFacts = personId => call(`${BASE}/${personId}/facts`)
export const addFact = (personId, fact) => call(`${BASE}/${personId}/facts`, json('POST', fact))
export const editFact = (personId, id, fact) => call(`${BASE}/${personId}/facts/${id}`, json('PATCH', fact))
export const deleteFact = (personId, id) => call(`${BASE}/${personId}/facts/${id}`, { method: 'DELETE' })
