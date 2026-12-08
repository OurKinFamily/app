/**
 * The gallery narrowed to a town or a state, as the header search hands it on.
 *
 * The address carries ?city=…&state=… (state alone for a whole state). The
 * page takes them into its filters and then drops them from the address, so
 * closing a photograph (history back) can't bring back a place you cleared.
 */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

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

/** Take ?city / ?state from the address into the page's filters. */
export function usePlaceFromUrl(setFilters) {
  const { search } = useLocation()
  const navigate = useNavigate()
  const p = new URLSearchParams(search)
  const city = p.get('city') || ''
  const state = p.get('state') || ''
  const asked = Boolean(city || state)
  const [takenFrom, setTakenFrom] = useState(null)
  if (asked && search !== takenFrom) {
    setTakenFrom(search)
    setFilters(f => ({ ...f, city, state }))
  }
  if (!asked && takenFrom !== null) setTakenFrom(null)
  useEffect(() => {
    if (asked) navigate({ search: '' }, { replace: true })
  }, [asked, navigate])
}
