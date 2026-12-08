import { describe, it, expect } from 'vitest'
import { scrapbookPage, printedPage, isPage } from '../../../src/lib/scrapbookPage'

const YEARBOOK = {
  context_subject: 'Triton Regional High School Yearbook, 1978',
  page_number: 78,
  content_date: '1978',
  content_date_precision: 'year',
  context_notes: 'Book page 74. Juniors page with a group photo.',
  transcription: '  Juniors\nP. Choolijian, Secretary.\n  ',
}

describe('printedPage', () => {
  it('reads the number printed on the page from the notes', () => {
    expect(printedPage('Book page 74. Juniors page.')).toBe('74')
  })
  it.each([[null], [''], ['Senior yearbook, Class of 1968']])('is null when the notes carry none (%s)', notes => {
    expect(printedPage(notes)).toBeNull()
  })
})

describe('isPage', () => {
  const item = { page_number: 78, context_notes: 'Book page 74. Juniors.' }
  it('matches the scan number', () => expect(isPage(item, '78')).toBe(true))
  it('matches the printed number', () => expect(isPage(item, ' 74 ')).toBe(true))
  it('does not substring-match other numbers', () => expect(isPage(item, '7')).toBe(false))
  it.each([['juniors'], [''], [null]])('ignores a query that is not a number (%s)', q => {
    expect(isPage(item, q)).toBe(false)
  })
})

describe('scrapbookPage', () => {
  it('is null for a photograph with no heritage block', () => {
    expect(scrapbookPage(null)).toBeNull()
  })

  describe('with a yearbook page', () => {
    const p = scrapbookPage(YEARBOOK)
    it('titles it with the book', () => expect(p.title).toBe('Triton Regional High School Yearbook, 1978'))
    it('gives both page numbers when they differ', () => expect(p.page).toBe('Page 78 · printed page 74'))
    it('dates it at its precision', () => expect(p.when).toBe('1978'))
    it('lifts the printed page out of the notes', () => expect(p.notes).toBe('Juniors page with a group photo.'))
    it('trims the transcription', () => expect(p.transcription).toBe('Juniors\nP. Choolijian, Secretary.'))
  })

  it('names one page number when the printed one matches', () => {
    expect(scrapbookPage({ page_number: 5, context_notes: 'Book page 5. Cover.' }).page).toBe('Page 5')
  })

  it('leaves out what was never recorded', () => {
    expect(scrapbookPage({ context_type: 'educational' })).toEqual({
      title: null, page: null, when: null, whenWhy: null, place: null, notes: null, transcription: null,
    })
  })

  it('keeps notes that carry no printed page', () => {
    expect(scrapbookPage({ context_notes: 'Senior yearbook', place_name: 'Haverhill', content_date_explanation: 'From the cover' }))
      .toMatchObject({ notes: 'Senior yearbook', place: 'Haverhill', whenWhy: 'From the cover' })
  })
})
