import { factDate } from './lifeFacts'

const BOOK_PAGE = /^Book page ([^.]+)\.\s*/

/** The number printed on the page ("74"), when the notes recorded one. */
export function printedPage(notes) {
  const m = BOOK_PAGE.exec(notes || '')
  return m ? m[1] : null
}

/**
 * Whether a search box entry is a page number, and this item that page:
 * either its scan number or the number printed on it. A bare number would
 * otherwise substring-match half the book ("7" is in 17, 70, 1972...).
 */
export function isPage(item, query) {
  const q = String(query || '').trim()
  if (!/^\d+$/.test(q)) return false
  return String(item.page_number) === q || printedPage(item.context_notes) === q
}

/**
 * What the lightbox says about a scanned scrapbook page: the heritage block
 * /gallery/detail returns, turned into the lines the info panel shows.
 *
 * Yearbook notes open with "Book page 74." — the number printed on the page,
 * which differs from the scan's file number. It is lifted out so it can sit
 * beside the page number instead of leading the description.
 */
export function scrapbookPage(heritage) {
  if (!heritage) return null
  const m = BOOK_PAGE.exec(heritage.context_notes || '')
  const printed = m ? m[1] : null
  const notes = (m ? heritage.context_notes.slice(m[0].length) : heritage.context_notes || '').trim()
  const page = [
    heritage.page_number != null ? `Page ${heritage.page_number}` : null,
    printed && String(printed) !== String(heritage.page_number) ? `printed page ${printed}` : null,
  ].filter(Boolean).join(' · ')
  return {
    title: heritage.context_subject || null,
    page: page || null,
    when: factDate(heritage.content_date, heritage.content_date_precision),
    whenWhy: heritage.content_date_explanation || null,
    place: heritage.place_name || null,
    notes: notes || null,
    transcription: (heritage.transcription || '').trim() || null,
  }
}
