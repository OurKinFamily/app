import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Remembers scroll position per pathname so navigating to a sub-page and back
// (e.g. gallery → photo → back) returns you to where you were.
// New pathnames start at 0. Year-only changes within /gallery (URL-sync from
// scroll position) are treated as the same view — no restore-to-saved jump.
const positions = new Map()

function isGalleryYearPath(p) {
  return p === '/gallery' || /^\/gallery\/\d{4}$/.test(p)
}

// A lightbox address is the page underneath plus /photo/<path>: opening one
// covers the page, it doesn't leave it. Treated as a page of its own, it sent
// the gallery back to the top behind the photograph, where newer months loaded
// in above, so the position restored on closing was somewhere else entirely.
function splitPhoto(pathname) {
  const m = pathname.match(/^(.*?)\/photo\/(.+)$/)
  return m ? { page: m[1] || '/', photo: m[2] } : { page: pathname, photo: null }
}

// The arrows may have moved well past the photograph that was clicked, so
// closing brings the last one seen into view. Nothing moves if it already is.
const HEADER = 64
function showTile(photo) {
  let path = photo
  try { path = decodeURIComponent(photo) } catch { /* a bare % in a filename */ }
  const tile = [...document.querySelectorAll('[data-media-path]')]
    .find(el => el.getAttribute('data-media-path') === path)
  if (!tile) return
  const { top, bottom } = tile.getBoundingClientRect()
  if (top < HEADER || bottom > window.innerHeight) tile.scrollIntoView({ block: 'center' })
}

export function ScrollToTop() {
  const { pathname } = useLocation()
  const lastPathRef = useRef(pathname)

  useEffect(() => {
    const last = lastPathRef.current
    lastPathRef.current = pathname
    const from = splitPhoto(last)
    const { page, photo } = splitPhoto(pathname)
    const samePage = last !== pathname && from.page === page

    // Skip the restore-to-saved jump when moving within the gallery year URLs —
    // the URL is just reflecting scroll position; don't fight the user.
    if (samePage) {
      // A frame later: going back, the browser puts its own remembered scroll
      // position back after this runs, and would undo it.
      if (from.photo && !photo) requestAnimationFrame(() => showTile(from.photo))
    } else if (!(isGalleryYearPath(last) && isGalleryYearPath(pathname))) {
      const saved = positions.get(page)
      window.scrollTo(0, saved ?? 0)
    }

    const onScroll = () => positions.set(page, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      positions.set(page, window.scrollY)
      window.removeEventListener('scroll', onScroll)
    }
  }, [pathname])

  return null
}
