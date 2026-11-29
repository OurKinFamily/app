import { describe, it, expect } from 'vitest'
import { timeAgo } from '../../../src/lib/timeAgo'

const NOW = Date.parse('2026-11-29T12:00:00Z')
const ago = ms => new Date(NOW - ms).toISOString()
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR

describe('timeAgo', () => {
  describe('with nothing to go on', () => {
    it.each([null, undefined, '', 'not a date'])('says Never for %p', v => {
      expect(timeAgo(v, NOW)).toBe('Never')
    })
  })

  it.each([
    ['moments ago', ago(30 * 1000), 'Now'],
    ['a future time (clock skew)', ago(-5 * MIN), 'Now'],
    ['minutes ago', ago(5 * MIN), '5 minutes ago'],
    ['an hour ago', ago(HOUR), '1 hour ago'],
    ['hours ago', ago(5 * HOUR), '5 hours ago'],
    ['a day ago', ago(DAY), 'Yesterday'],
    ['days ago', ago(3 * DAY), '3 days ago'],
    ['a week ago', ago(8 * DAY), 'Last week'],
    ['weeks ago', ago(20 * DAY), '3 weeks ago'],
    ['a month ago', ago(35 * DAY), 'Last month'],
    ['months ago', ago(100 * DAY), '3 months ago'],
    ['over a year ago', '2025-08-15T00:00:00Z', 'Aug 2025'],
  ])('describes %s', (_case, iso, want) => {
    expect(timeAgo(iso, NOW)).toBe(want)
  })

  it('uses the real clock when none is given', () => {
    expect(timeAgo(new Date().toISOString())).toBe('Now')
  })
})
