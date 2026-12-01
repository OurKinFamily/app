import { thumbUrl } from '../lib/media'

/**
 * The blurred wall of photographs behind a page's title — a person's faces
 * across the years (PersonHero), an album's own pictures (AlbumHeader).
 *
 * Blurred and dimmed into texture so the words over it stay legible, with a
 * horizontal gradient darkest at the centre and clear at both edges: the outer
 * photographs stay bright, the words sit on a dark core.
 *
 * Absolutely positioned; the parent is `position: relative` and supplies the
 * dark background colour that shows when there are no photographs at all.
 */

// Tuned against real photographs rather than picked from a palette.
const BLUR = '2.2px'
const BASE_DIM = 0.62      // flat wash over the whole mosaic
const CENTRE_DIM = 0.68    // extra darkness behind the words
const BRIGHTNESS = 0.88
const SATURATION = 0.85

const TILES = 15           // 5 x 3

export function HeroMosaic({ paths }) {
  const tiles = spread(paths, TILES)
  return (
    <>
      {tiles.length > 0 && (
        <div aria-hidden style={{
          position: 'absolute', inset: 0, display: 'grid', gap: 2,
          gridTemplateColumns: `repeat(${columnsFor(tiles.length)}, 1fr)`,
          gridAutoRows: '1fr',
        }}>
          {tiles.map(path => (
            <img
              key={path}
              src={thumbUrl(path)}
              alt=""
              loading="lazy"
              style={{
                width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                filter: `saturate(${SATURATION}) brightness(${BRIGHTNESS})`,
              }}
            />
          ))}
        </div>
      )}

      {/* Darkest behind the words, clear at the edges. */}
      <div aria-hidden style={{
        position: 'absolute', inset: 0,
        backdropFilter: `blur(${BLUR})`, WebkitBackdropFilter: `blur(${BLUR})`,
        background: [
          `linear-gradient(to right,
             rgba(0,0,0,0) 0%,
             rgba(0,0,0,${CENTRE_DIM * 0.45}) 18%,
             rgba(0,0,0,${CENTRE_DIM}) 50%,
             rgba(0,0,0,${CENTRE_DIM * 0.45}) 82%,
             rgba(0,0,0,0) 100%)`,
          `rgba(6,8,11,${BASE_DIM})`,
        ].join(','),
      }} />
    </>
  )
}

/**
 * An even spread across the list rather than the first N, so the mosaic covers
 * a life (or a holiday) instead of whichever month the API returned first.
 */
function spread(paths, want) {
  const all = (paths || []).filter(Boolean)
  if (all.length <= want) return all
  const step = all.length / want
  return Array.from({ length: want }, (_, i) => all[Math.floor(i * step)])
}

/** Keep the grid tidy when there are only a handful of photographs. */
function columnsFor(n) {
  if (n >= 15) return 5
  if (n >= 8) return 4
  if (n >= 3) return 3
  return n || 1
}
