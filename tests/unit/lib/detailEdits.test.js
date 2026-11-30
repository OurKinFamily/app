import { describe as group, it, expect } from 'vitest'
import { describe, redate, relocate, setHidden } from '../../../src/lib/detailEdits'

const base = {
  description: 'old',
  timestamp: { value: '2001-01-01T12:00:00', source: 'exif', confidence: 'low', timezone: 'America/New_York' },
  location: { latitude: 1, longitude: 2, city: 'Old Town', state: 'VT', county: 'X', landmarks: [{ name: 'Hill' }] },
  hidden: false,
}

group('detailEdits', () => {
  group('describe', () => {
    it('sets the description', () => {
      expect(describe(base, 'Henry at the lake').description).toBe('Henry at the lake')
    })
  })

  group('redate', () => {
    const d = redate(base, { timestamp: '1999-05-01T12:00:00', precision: 'month' })
    it('sets the date and how precise it is', () => {
      expect(d.timestamp).toMatchObject({ value: '1999-05-01T12:00:00', precision: 'month' })
    })
    it('marks it manual and sure, as the api does', () => {
      expect(d.timestamp).toMatchObject({ source: 'manual', confidence: 'high' })
    })
    it('keeps the zone it was taken in', () => {
      expect(d.timestamp.timezone).toBe('America/New_York')
    })
    it('copes with a plain-text date', () => {
      expect(redate({ timestamp: '2001-01-01' }, { timestamp: '1999-05-01T12:00:00', precision: 'day' }).timestamp.value)
        .toBe('1999-05-01T12:00:00')
    })
  })

  group('relocate', () => {
    const d = relocate(base, { latitude: 44.47, longitude: -73.21, place_name: 'Burlington, Vermont' })
    it('moves the pin', () => {
      expect(d.location).toMatchObject({ latitude: 44.47, longitude: -73.21 })
    })
    it('names the new place, as the api stores it', () => {
      expect(d.location.city).toBe('Burlington, Vermont')
    })
    it('drops what described the old place', () => {
      expect(d.location).toMatchObject({ state: null, county: null, landmarks: [] })
    })
    it('leaves the name empty when none was given', () => {
      expect(relocate({}, { latitude: 1, longitude: 2 }).location.city).toBeNull()
    })
  })

  group('setHidden', () => {
    it('hides and unhides', () => {
      expect(setHidden(base, true).hidden).toBe(true)
      expect(setHidden({ hidden: true }, false).hidden).toBe(false)
    })
  })
})
