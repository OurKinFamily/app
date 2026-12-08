/**
 * The gallery narrowed to a town or a state, as the header search hands it on.
 *
 * The address carries ?city=…&state=… (state alone for a whole state); the
 * gallery reads its filters from the address (galleryFilters.fromQuery).
 */

const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'Washington, D.C.',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee',
  TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}

/** What the chip says: "Austin, TX", or "Texas" for a whole state. */
export function placeLabel({ city, state }) {
  if (city) return state ? `${city}, ${state}` : city
  return STATE_NAMES[state] ?? state ?? ''
}

/** Where a picked place opens: the gallery, narrowed to it. */
export function placeHref({ city, state }) {
  const q = new URLSearchParams()
  if (city) q.set('city', city)
  if (state) q.set('state', state)
  return `/?${q}`
}
