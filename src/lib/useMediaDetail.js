import { useEffect, useState } from 'react'
import { savedUpTo, settle, useSettledCount } from './pendingEdits'

/**
 * Everything /gallery/detail knows about one photograph. Lifted out of the
 * info panel (MediaInfoPanel), which had grown past the line limit.
 */
export function useMediaDetail(path, version, revision) {
  // Stamped with the path AND the version it belongs to, so switching
  // photographs invalidates the old detail during render rather than via an
  // effect that sets state and triggers a second pass.
  //
  // The version matters because editing a photograph does not change its path.
  // Cropping moves every face box, and keyed on path alone this went on
  // showing the boxes from before the crop until the page was reloaded.
  //
  // A revision bump, or a save from the pending queue (app#143), refetches
  // WITHOUT clearing: the panel keeps showing what it has until the new
  // detail lands. Clearing it blanked the panel for the length of a request
  // after every edit.
  const base = `${path}@${version || 0}`
  const saved = useSettledCount(path)
  const [state, setState] = useState({ base, detail: null })
  if (state.base !== base) setState({ base, detail: null })

  useEffect(() => {
    if (!path) return
    let alive = true
    // Saved edits up to here will be in what comes back; drop them then.
    const upTo = savedUpTo(path)
    fetch(`/api/gallery/detail?path=${encodeURIComponent(path)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!alive || !d) return
        setState({ base, detail: d })
        settle(path, upTo)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [path, base, revision, saved])

  return state.base === base ? state.detail : null
}
