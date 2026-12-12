import { C } from './tokens'
import { printedPage } from '../lib/scrapbookPage'

/**
 * The pages and papers inside a scrapbook.
 *
 * Square tiles rather than the justified rows the gallery uses: these are
 * scans of documents, letters and yearbook pages, mostly the same shape and
 * mostly portrait, and justifying them produces a wall of identical rectangles
 * with no rhythm to it. A grid reads as "a box of papers", which is what it is.
 *
 * The caption matters more here than in the gallery. A photograph is legible
 * on sight; a page of somebody's address book is not, and "Page 14" or the
 * subject somebody wrote down is the only way to tell two apart.
 */
export function ScrapbookItems({ items, onOpen }) {
  if (!items?.length) return null

  return (
    <div style={{
      display: 'grid', gap: 10,
      gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))',
    }}>
      {items.map((item, i) => (
        <button
          key={item.path || i}
          type="button"
          onClick={() => onOpen(i)}
          title={caption(item) || undefined}
          style={{
            border: 0, background: 'none', padding: 0, cursor: 'pointer',
            textAlign: 'left', font: 'inherit',
          }}
        >
          <span style={{
            display: 'block', aspectRatio: '1 / 1', borderRadius: 8,
            overflow: 'hidden', background: C.hover,
            border: `1px solid ${C.border}`, position: 'relative',
          }}>
            {/* The page number, readable at a glance, so a page can be found
                by number while scrolling (Stephen, 2026-12-08). */}
            {item.page_number != null && (
              <span style={{
                position: 'absolute', top: 6, left: 6, minWidth: 22, height: 20,
                padding: '0 6px', borderRadius: 10, boxSizing: 'border-box',
                background: 'rgba(32,33,36,0.78)', color: '#fff',
                fontSize: 11.5, fontWeight: 600, lineHeight: '20px', textAlign: 'center',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {item.page_number}
              </span>
            )}
            {/* Who sings lead on a taped song (Cassette Wall), e.g. "🎤 Jimmy". */}
            {item.vocals && (
              <span style={{
                position: 'absolute', bottom: 6, left: 6, zIndex: 1,
                height: 20, padding: '0 8px', borderRadius: 10, boxSizing: 'border-box',
                background: 'rgba(176,58,46,0.92)', color: '#fff',
                fontSize: 11.5, fontWeight: 600, lineHeight: '20px', whiteSpace: 'nowrap',
              }}>
                🎤 {item.vocals}
              </span>
            )}
            {item.thumbnail_url && (
              <img
                src={item.thumbnail_url}
                alt=""
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
          </span>
          <span style={{
            display: 'block', fontSize: 11.5, color: C.text, marginTop: 5,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {caption(item)}
          </span>
          {secondary(item) && (
            <span style={{
              display: 'block', fontSize: 10.5, color: C.muted,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {secondary(item)}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

const caption = it =>
  it.context_subject
  || (it.page_number != null ? `Page ${it.page_number}` : null)
  || it.collection_name
  || 'Untitled'

// The printed page number leads when it differs from the scan's, since it's
// the one you see on the page itself.
const secondary = it => {
  const printed = printedPage(it.context_notes)
  return [
    printed && String(printed) !== String(it.page_number) ? `printed p. ${printed}` : null,
    // A date marked low-confidence is a guess; the tile doesn't print it as
    // fact. The page's own details still show it, with how it was reached.
    it.content_date_confidence === 'low' ? null : it.content_date, it.place_name,
  ].filter(Boolean).join(' · ')
}
