import { useLayoutEffect, useRef, useState } from 'react'

/**
 * For a popup drawn in document.body (via createPortal) that should look as
 * if it hangs below its button.
 *
 * Drawn in place, a popup is cut off by any parent that clips its overflow —
 * the album hero does. So the popup goes to document.body, and an empty
 * anchor stays where it used to sit (just below the parent, at its `align`
 * edge). The popup is placed at the anchor's spot on screen, follows it on
 * scroll and resize, and is kept 8px inside the window.
 *
 * Render `anchor` in place; render the popup at `at` with position: fixed.
 * `at` is null for the moment before the anchor has been measured.
 */
export function usePinnedPopup(align, width) {
  const ref = useRef(null)
  const [at, setAt] = useState(null)

  useLayoutEffect(() => {
    const place = () => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const left = align === 'right' ? r.right - width : r.left
      setAt({ top: r.top, left: Math.max(8, Math.min(left, window.innerWidth - width - 8)) })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [align, width])

  const anchor = (
    <span
      ref={ref}
      aria-hidden="true"
      style={{ position: 'absolute', top: '100%', [align]: 0, width: 0, height: 0 }}
    />
  )
  return { anchor, at }
}
