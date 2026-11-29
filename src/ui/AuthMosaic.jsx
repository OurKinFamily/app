import { useEffect } from 'react'
import { LOGIN_MOSAIC, MOSAIC_SIZE, MOSAIC_ON_TOP } from './loginMosaicPhotos'

/**
 * A table scattered with family photographs, blurred and dimmed into texture
 * behind the sign-in card. Same idea as the person page's hero, scaled to a room.
 *
 * Tiles come in several shapes so it reads as a pile of prints rather than a
 * spreadsheet; `grid-auto-flow: dense` back-fills the holes the big ones leave.
 * The pattern repeats, so it doesn't matter how many photographs there are.
 *
 * The files are static (public/login-mosaic/), not archive URLs — see
 * loginMosaicPhotos.js for why.
 */
const SHAPES = ['big', 'one', 'wide', 'one', 'tall', 'one', 'one', 'wide',
                'one', 'big', 'one', 'tall', 'one', 'wide', 'one', 'one']
const SPAN = {
  one: {},
  wide: { gridColumn: 'span 2' },
  tall: { gridRow: 'span 2' },
  big: { gridColumn: 'span 2', gridRow: 'span 2' },
  huge: { gridColumn: 'span 3', gridRow: 'span 3' },
}

// Prints scattered on a table: each tilts up to MAX_TILT either way, and is
// scaled up a touch so neighbours overlap and no table shows at the corners.
const MAX_TILT = 10
const OVERLAP = 1.08

/** A tilt that's random-looking but the same on every visit for that tile. */
function tilt(key) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0) / 4294967295 * 2 - 1) * MAX_TILT
}

// Tuned by eye against the photographs, like PersonHero's.
const BLUR = 3
const DIM = 0.58

export function AuthMosaic({ photos = LOGIN_MOSAIC }) {
  // The app reserves a scrollbar's width on the right of every page. A wall
  // that's meant to run off the edge can't have a white stripe down one side.
  useEffect(() => {
    const html = document.documentElement
    const was = html.style.scrollbarGutter
    html.style.scrollbarGutter = 'auto'
    return () => { html.style.scrollbarGutter = was }
  }, [])

  // Three times over, so a tall phone or a wide monitor never runs out of table.
  const tiles = [...photos, ...photos, ...photos]
  return (
    <div aria-hidden style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: '#0b0d10' }}>
      <div style={{
        // Hang the pile past all four edges so every side cuts through photos,
        // never ends on a tidy row. Also hides the blur's soft rim.
        position: 'absolute', inset: '-110px',
        display: 'grid', gap: 3,
        gridTemplateColumns: 'repeat(auto-fill, 170px)',
        gridAutoRows: 170, gridAutoFlow: 'dense',
        filter: `blur(${BLUR}px) saturate(.85) brightness(.9)`,
      }}>
        {tiles.map((file, i) => (
          <img key={i} src={`/login-mosaic/${file}`} alt="" style={{
            width: '100%', height: '100%', objectFit: 'cover', display: 'block',
            transform: `rotate(${tilt(file + i).toFixed(2)}deg) scale(${OVERLAP})`,
            boxShadow: '0 6px 18px rgba(0,0,0,.45)',
            zIndex: MOSAIC_ON_TOP.includes(file) ? 2 : 'auto',
            ...SPAN[MOSAIC_SIZE[file] || SHAPES[i % SHAPES.length]],
          }} />
        ))}
      </div>
      {/* A flat wash, plus a soft pool of extra dark behind the card. */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(ellipse 520px 600px at 50% 46%, rgba(6,8,11,.45), rgba(6,8,11,0)),
                     rgba(6,8,11,${DIM})`,
      }} />
    </div>
  )
}
