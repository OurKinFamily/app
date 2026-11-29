import { describe, it, expect } from 'vitest'
import { describeValue, groupChanges, dayLabel, timeLabel } from '../../../src/lib/describeChange'

describe('describeValue', () => {
  it.each([
    [{ timestamp: '2001-01-01T00:00:00-05:00', precision: 'year' }, '2001'],
    [{ timestamp: '1987-07-01T00:00:00', precision: 'month' }, 'July 1987'],
    [{ timestamp: '1998-06-01T00:00:00-04:00', precision: 'day' }, 'June 1, 1998'],
    [{ timestamp: '1998-06-01T23:00:00Z', precision: null }, 'June 1, 1998'],
    [{ timestamp: null }, 'no date'],
  ])('says a date the way it is meant: %j → %s', (v, out) => {
    expect(describeValue('date', v)).toBe(out)
  })

  it('names a place, or its coordinates, or its absence', () => {
    expect(describeValue('place', { latitude: 42.8, longitude: -71.1, place_name: 'Plaistow' })).toBe('Plaistow')
    expect(describeValue('place', { latitude: 42.81633, longitude: -71.06402 })).toBe('42.8163, -71.0640')
    expect(describeValue('place', { latitude: null })).toBe('no place')
  })

  it('gives a caption as written', () => {
    expect(describeValue('caption', { description: 'Lake day' })).toBe('Lake day')
    expect(describeValue('caption', { description: null })).toBe('')
  })

  it('says nothing for nothing, and for a field it doesn’t know', () => {
    expect(describeValue('date', null)).toBe('nothing')
    expect(describeValue('faces', { x: 1 })).toBe('')
  })
})

describe('groupChanges', () => {
  const now = new Date(2026, 10, 29, 15, 0)
  const at = (d, h = 12) => new Date(2026, 10, d, h).toISOString()

  it('groups by day and folds a bulk edit into one row', () => {
    const days = groupChanges([
      { id: 5, created_at: at(29, 14), batch_id: 'b1' },
      { id: 4, created_at: at(29, 14), batch_id: 'b1' },
      { id: 3, created_at: at(29, 9), batch_id: null },
      { id: 2, created_at: at(28), batch_id: null },
    ], now)
    expect(days.map(d => d.day)).toEqual(['Today', 'Yesterday'])
    expect(days[0].items.map(i => [i.id, i.members.length])).toEqual([[5, 2], [3, 1]])
  })
})

describe('dayLabel and timeLabel', () => {
  const now = new Date(2026, 10, 29, 15, 0)
  it('reads like a person would say it', () => {
    expect(dayLabel(new Date(2026, 10, 26), now)).toBe('Thursday')
    expect(dayLabel(new Date(2026, 9, 3), now)).toBe('October 3')
    expect(dayLabel(new Date(2025, 9, 3), now)).toBe('October 3, 2025')
    expect(dayLabel(new Date())).toBe('Today')
    expect(timeLabel(new Date(2026, 10, 29, 14, 5))).toBe('2:05 pm')
  })
})
