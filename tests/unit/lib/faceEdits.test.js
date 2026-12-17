import { describe, it, expect } from 'vitest'
import { tagFace, untagFace, dismissFace, rejectGuess, nameFor } from '../../../src/lib/faceEdits'

const box = { x: 0, y: 0, w: 1, h: 1 }
function setupDetail(extra = {}) {
  return {
    people: [{ face_index: 0, id: 'p1', name: 'Henry Young', bbox: box, crop_url: '/c0' }],
    unidentified: [{ face_index: 1, bbox: box, crop_url: '/c1', suggestion: { person_id: 'p2', name: 'Margaret Young' } }],
    dismissed: [{ face_index: 2, bbox: box, crop_url: '/c2' }],
    ...extra,
  }
}

describe('faceEdits', () => {
  describe('nameFor', () => {
    it('uses the name it was given', () => {
      expect(nameFor(setupDetail(), 1, { id: 'p9', name: 'Amelia Young' })).toBe('Amelia Young')
    })
    it('prefers what they are known as', () => {
      expect(nameFor(setupDetail(), 1, { name: 'Margaret Rose Young', known_as: 'Maggie' })).toBe('Maggie')
    })
    it('falls back to the guess being confirmed', () => {
      expect(nameFor(setupDetail(), 1, { id: 'p2' })).toBe('Margaret Young')
    })
    it('does not borrow a guess about somebody else', () => {
      expect(nameFor(setupDetail(), 1, { id: 'p3' })).toBeNull()
    })
    it('has nothing to say about a face without a guess', () => {
      expect(nameFor(setupDetail(), 2, { id: 'p2' })).toBeNull()
    })
    it('copes with no detail yet', () => {
      expect(nameFor(null, 1, null)).toBeNull()
    })
  })

  describe('tagFace', () => {
    it('moves an unnamed face into the people, named', () => {
      const d = tagFace(setupDetail(), 1, { id: 'p2' })
      expect(d.unidentified).toEqual([])
      expect(d.people.at(-1)).toMatchObject({ face_index: 1, id: 'p2', name: 'Margaret Young', bbox: box, crop_url: '/c1' })
    })
    it('names a dismissed face too', () => {
      const d = tagFace(setupDetail(), 2, { id: 'p5', name: 'Amelia Young' })
      expect(d.dismissed).toEqual([])
      expect(d.people.at(-1).name).toBe('Amelia Young')
    })
    it('renames a face already named as somebody else', () => {
      const d = tagFace(setupDetail(), 0, { id: 'p5', name: 'Amelia Young' })
      expect(d.people).toEqual([expect.objectContaining({ face_index: 0, id: 'p5', bbox: box })])
    })
    it('changes nothing once the refetch already has the tag', () => {
      const d = setupDetail()
      expect(tagFace(d, 0, { id: 'p1' })).toBe(d)
    })
    it('names a brand-new person, who has no id yet', () => {
      const d = tagFace(setupDetail(), 1, { name: 'Cousin Ed' })
      expect(d.people.at(-1)).toMatchObject({ name: 'Cousin Ed', id: undefined })
    })
    it('copes with a face it cannot find and lists that are missing', () => {
      const d = tagFace({}, 7, { id: 'p1', name: 'Henry Young' })
      expect(d.people).toEqual([expect.objectContaining({ face_index: 7, bbox: undefined })])
    })
  })

  describe('untagFace', () => {
    it('puts the face back among the unnamed', () => {
      const d = untagFace(setupDetail(), 0, 'p1')
      expect(d.people).toEqual([])
      expect(d.unidentified.at(-1)).toEqual({ face_index: 0, bbox: box, crop_url: '/c0' })
    })
    it('changes nothing if the face is somebody else now', () => {
      const d = setupDetail()
      expect(untagFace(d, 0, 'p9')).toBe(d)
    })
    it('takes somebody off the whole photo, leaving their face tag and no loose face', () => {
      const whole = { id: 'p1', name: 'Henry Young', face_index: null }
      const before = setupDetail()
      const d = untagFace({ ...before, people: [...before.people, whole] }, null, 'p1')
      expect(d.people).toEqual(before.people)
      expect(d.unidentified).toEqual(before.unidentified)
    })
    it('changes nothing when nobody is on the whole photo', () => {
      const d = setupDetail()
      expect(untagFace(d, null, 'p1')).toBe(d)
      const bare = {}
      expect(untagFace(bare, null, 'p1')).toBe(bare)
    })
    it('changes nothing once the refetch has it untagged', () => {
      const d = setupDetail({ people: [] })
      expect(untagFace(d, 0, 'p1')).toBe(d)
    })
  })

  describe('dismissFace', () => {
    it('moves an unnamed face to the dismissed', () => {
      const d = dismissFace(setupDetail(), 1)
      expect(d.unidentified).toEqual([])
      expect(d.dismissed.map(f => f.face_index)).toEqual([2, 1])
    })
    it('brings a dismissed face back', () => {
      const d = dismissFace(setupDetail(), 2, true)
      expect(d.dismissed).toEqual([])
      expect(d.unidentified.map(f => f.face_index)).toEqual([1, 2])
    })
    it('changes nothing once it has already moved', () => {
      const d = setupDetail()
      expect(dismissFace(d, 2)).toBe(d)
    })
  })

  describe('rejectGuess', () => {
    it('drops the guess and keeps the face', () => {
      const d = rejectGuess(setupDetail(), 1, 'p2')
      expect(d.unidentified).toEqual([expect.objectContaining({ face_index: 1, suggestion: null })])
    })
    it('leaves the other faces as they were', () => {
      const base = setupDetail({ unidentified: [...setupDetail().unidentified, { face_index: 3 }] })
      expect(rejectGuess(base, 1, 'p2').unidentified[1]).toBe(base.unidentified[1])
    })
    it('changes nothing when the guess is about somebody else', () => {
      const d = setupDetail()
      expect(rejectGuess(d, 1, 'p9')).toBe(d)
    })
    it('changes nothing for a face it cannot find', () => {
      const d = setupDetail()
      expect(rejectGuess(d, 8, 'p2')).toBe(d)
    })
  })
})
