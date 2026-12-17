import { useEffect, useRef } from 'react'

/**
 * Enter does the one obvious thing, such as accepting a crop.
 *
 * Listens ahead of the page and takes the key for itself: the toolbar button
 * that opened the tool still has the focus, and Enter would press it again.
 * A button inside `ref` (Cancel, say) that has been tabbed to keeps its own
 * Enter, and so does a text field. A held-down key counts once.
 */
export function useEnterKey(ref, action) {
  const latest = useRef(action)
  useEffect(() => { latest.current = action }, [action])

  useEffect(() => {
    const onKey = e => {
      if (e.key !== 'Enter') return
      if (e.target.matches?.('input, textarea, select, [contenteditable]')) return
      if (e.target.matches?.('button') && ref.current?.contains(e.target)) return
      e.preventDefault()
      if (!e.repeat) latest.current?.()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [ref])
}
