import { useState } from 'react'

/**
 * The original, repaired and color versions of the photo on screen, and which
 * one is being looked at.
 *
 * The choice is remembered with its photo, so the next photo starts on the
 * version chosen for it. `url` is set only while looking at a different
 * version from the one shown everywhere.
 */
export function usePhotoVersions(item, detail) {
  const [looking, setLooking] = useState(null)
  const versions = detail?.path === item?.path ? detail?.versions ?? null : null
  const viewing = looking?.path === item?.path ? looking?.name : versions?.showing
  const other = viewing !== versions?.showing && versions?.choices.find(c => c.name === viewing)
  return {
    versions,
    viewing,
    url: other ? other.url : null,
    view: name => setLooking({ path: item.path, name }),
    reset: () => setLooking(null),
  }
}
