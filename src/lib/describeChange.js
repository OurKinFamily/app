/**
 * A change-log value in the words a family member would use.
 *
 * Dates honour their precision — a year-only date is stored as Jan 1 but
 * means "sometime that year", so it reads "2001", never "January 1, 2001".
 * The date part is read straight off the string, not through Date, so a
 * stored midnight never slides into the previous day in a western timezone.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

export function describeValue(field, v) {
  if (!v) return 'nothing'
  if (field === 'date') {
    if (!v.timestamp) return 'no date'
    const [y, m, d] = v.timestamp.slice(0, 10).split('-').map(Number)
    if (v.precision === 'year') return String(y)
    if (v.precision === 'month') return `${MONTHS[m - 1]} ${y}`
    return `${MONTHS[m - 1]} ${d}, ${y}`
  }
  if (field === 'place') {
    if (v.latitude == null) return 'no place'
    return v.place_name || `${v.latitude.toFixed(4)}, ${v.longitude.toFixed(4)}`
  }
  if (field === 'caption') return v.description || ''
  return ''
}

/** Group newest-first changes into days, and a bulk edit into one row. */
export function groupChanges(changes, now = new Date()) {
  const days = []
  const seenBatch = new Map()
  for (const c of changes) {
    if (c.batch_id && seenBatch.has(c.batch_id)) {
      seenBatch.get(c.batch_id).members.push(c)
      continue
    }
    const row = { ...c, members: [c] }
    if (c.batch_id) seenBatch.set(c.batch_id, row)
    const day = dayLabel(new Date(c.created_at), now)
    const last = days[days.length - 1]
    if (last && last.day === day) last.items.push(row)
    else days.push({ day, items: [row] })
  }
  return days
}

export function dayLabel(when, now = new Date()) {
  const startOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((startOf(now) - startOf(when)) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return when.toLocaleDateString('en-US', { weekday: 'long' })
  return when.toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', ...(when.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  })
}

export function timeLabel(when) {
  return when.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()
}
