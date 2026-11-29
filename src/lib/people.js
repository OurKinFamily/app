/**
 * How a person is named in the app (Stephen, 2026-11-29; issue #128): the
 * full name, always — "Henry" alone could be three people in a family
 * archive. Their nickname appears beside it where there's room, and only when
 * it adds something: not empty, not the full name, not just their first name.
 */
export const displayName = p => p.name || p.known_as

export const otherName = p => {
  const k = (p.known_as || '').trim()
  const name = (p.name || '').trim()
  if (!k || k === name || k === name.split(/\s+/)[0]) return null
  return k
}
