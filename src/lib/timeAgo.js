/**
 * "Now", "5 minutes ago", "Yesterday", "3 weeks ago", "Aug 2026" — how a
 * person would say when something last happened, not a timestamp.
 *
 * Past a year it gives the month and year: "14 months ago" is harder to
 * picture than "Sep 2025". `now` is injectable so tests don't depend on the
 * clock.
 */
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return 'Never'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'Never'
  const mins = Math.max(0, Math.round((now - then) / 60000))
  if (mins < 2) return 'Now'
  if (mins < 60) return `${mins} minutes ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  const weeks = Math.round(days / 7)
  if (days < 30) return weeks === 1 ? 'Last week' : `${weeks} weeks ago`
  if (days < 365) {
    const months = Math.round(days / 30)
    return months <= 1 ? 'Last month' : `${months} months ago`
  }
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}
