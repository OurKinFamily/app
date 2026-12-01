import { useEffect, useMemo, useRef, useState } from 'react'
import { C } from './tokens'

/**
 * The way to somewhere far away.
 *
 * The gallery loads forwards from wherever you are, so there is no scrollbar
 * spanning the whole archive to drag — and there shouldn't be. A scrollbar over
 * 151,689 photographs is a lie about distance: it says a decade is two
 * centimetres and every pixel is four hundred pictures.
 *
 * This says where things are instead. Years are always there; rest on one and
 * its months open IN PLACE, pushing the years below it down. A flyout beside
 * the rail was quicker to reach but read as a separate menu — expanding in
 * place keeps it one list, and the months are plainly part of the year they
 * belong to.
 *
 * The delay matters. Opening on contact means the rail rearranges itself under
 * anyone crossing it on the way to something else.
 */

const OPEN_DELAY_MS = 450

// Below the app header and the page's title row (and its Select button).
const STICK_AT = 112

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function DateScrubber({ buckets, current, onJump }) {
  const [openYear, setOpenYear] = useState(null)
  const [over, setOver] = useState(false)
  const timer = useRef(null)
  const navRef = useRef(null)
  // Never above the top of the gallery it belongs to: on a page with a hero
  // (album, favorites) the rail used to start over the hero. It follows the
  // grid's top down there, then sticks at STICK_AT once that scrolls past.
  const [top, setTop] = useState(STICK_AT)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Buckets arrive newest-first as "YYYY-MM"; group them under their year.
  const years = useMemo(() => {
    const byYear = new Map()
    for (const b of buckets || []) {
      const y = b.bucket.slice(0, 4)
      if (!byYear.has(y)) byYear.set(y, { year: y, count: 0, months: [] })
      const entry = byYear.get(y)
      entry.count += b.count
      entry.months.push(b)
    }
    return [...byYear.values()]
  }, [buckets])

  const shown = years.length > 0
  useEffect(() => {
    const grid = navRef.current?.parentElement
    if (!grid) return
    const place = () => setTop(Math.max(STICK_AT, Math.round(grid.getBoundingClientRect().top)))
    place()
    window.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    // The hero's photographs load and the page above the grid changes height.
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    ro?.observe(document.body)
    return () => {
      window.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
      ro?.disconnect()
    }
  }, [shown])

  if (!shown) return null

  const currentYear = current?.slice(0, 4)

  const hoverYear = year => {
    clearTimeout(timer.current)
    // Already open elsewhere: switch straight away. The wait is for deciding
    // to open at all, not for moving between years once you are reading.
    if (openYear && openYear !== year) { setOpenYear(year); return }
    timer.current = setTimeout(() => setOpenYear(year), OPEN_DELAY_MS)
  }

  return (
    <nav
      ref={navRef}
      aria-label="Jump to a date"
      onMouseEnter={() => setOver(true)}
      onMouseLeave={() => {
        clearTimeout(timer.current)
        setOpenYear(null)
        setOver(false)
      }}
      style={{
        position: 'fixed', top, right: 8, zIndex: 15,
        display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
        gap: 1, maxHeight: `calc(100vh - ${top + 33}px)`, overflowY: 'auto',
        // No scrollbar of its own: the rail is the navigation.
        scrollbarWidth: 'none',
        padding: '8px 6px',
        // At rest the years float over the photographs, which is quiet but
        // hard to read against a bright one. Reaching for the rail brings a
        // ground with it.
        borderRadius: 14,
        background: over ? 'rgba(32,33,36,.9)' : 'transparent',
        backdropFilter: over ? 'blur(3px)' : 'none',
        transition: 'background 140ms ease',
      }}
    >
      {years.map(y => {
        const isCurrent = y.year === currentYear
        const isOpen = openYear === y.year
        return (
          <div
            key={y.year}
            onMouseEnter={() => hoverYear(y.year)}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}
          >
            <button
              type="button"
              onClick={() => onJump?.(y.months[0].bucket)}
              title={`${y.count} photos`}
              style={{
                border: 0, cursor: 'pointer',
                background: isCurrent ? C.activeText : 'transparent',
                color: isCurrent ? '#fff' : (over ? 'rgba(255,255,255,.88)' : C.muted),
                // Unreadable over a dark photograph without something behind
                // it, and there is no ground until the rail is hovered.
                textShadow: over ? 'none' : '0 1px 2px rgba(255,255,255,.75)',
                borderRadius: 10, padding: '2px 8px',
                fontSize: 11.5, fontWeight: isCurrent || isOpen ? 600 : 400,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {y.year}
            </button>

            {/* In place, between this year and the next, so the list stays one
                list and the months are visibly part of their year. */}
            {isOpen && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
                gap: 1, padding: '2px 0 4px',
              }}>
                {y.months.map(m => (
                  <button
                    key={m.bucket}
                    type="button"
                    title={`${m.count} photos`}
                    onClick={() => onJump?.(m.bucket)}
                    style={{
                      border: 0, cursor: 'pointer',
                      background: m.bucket === current ? C.activeBg : 'transparent',
                      color: m.bucket === current ? C.activeText : 'rgba(255,255,255,.7)',
                      borderRadius: 8, padding: '1px 8px',
                      fontSize: 10.5, lineHeight: 1.5,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {MONTHS[Number(m.bucket.slice(5, 7)) - 1]}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}
