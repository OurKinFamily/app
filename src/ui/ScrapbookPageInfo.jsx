import { useState } from 'react'
import { BookOpen, CalendarDays, MapPin } from 'lucide-react'
import { C } from './tokens'
import { Row, SectionLabel } from './InfoPanelParts'
import { scrapbookPage } from '../lib/scrapbookPage'

// Past this many characters the transcription folds, so a dense yearbook page
// doesn't push everything else in the panel out of reach.
const FOLD_AT = 700

/**
 * The lightbox's account of a scanned page: which book, which page, when,
 * what's on it, and the words printed on it. A photograph from the camera has
 * none of this and renders nothing (Stephen, 2026-12-08: the sidebar said
 * almost nothing about a yearbook page, though the archive knew plenty).
 */
export function ScrapbookPageInfo({ heritage }) {
  const p = scrapbookPage(heritage)
  const [open, setOpen] = useState(false)
  if (!p) return null
  const long = p.transcription && p.transcription.length > FOLD_AT

  return (
    <>
      <SectionLabel>This page</SectionLabel>
      <Row icon={BookOpen} primary={p.title} secondary={p.page} />
      <Row icon={CalendarDays} primary={p.when} secondary={p.whenWhy} />
      <Row icon={MapPin} primary={p.place} />
      {p.notes && (
        <p style={{ fontSize: 12.5, lineHeight: 1.5, color: C.muted, margin: '4px 0 0 30px' }}>
          {p.notes}
        </p>
      )}

      {p.transcription && (
        <>
          <SectionLabel>What it says</SectionLabel>
          <div
            style={{
              whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.55, color: C.text,
              background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8,
              padding: '10px 12px', maxHeight: long && !open ? 220 : 'none', overflow: 'hidden',
              position: 'relative',
            }}
          >
            {p.transcription}
          </div>
          {long && (
            <button
              type="button"
              onClick={() => setOpen(o => !o)}
              style={{
                border: 0, background: 'transparent', color: C.activeText, cursor: 'pointer',
                fontSize: 12, padding: '6px 0 0',
              }}
            >
              {open ? 'Show less' : 'Show all of it'}
            </button>
          )}
        </>
      )}
    </>
  )
}
