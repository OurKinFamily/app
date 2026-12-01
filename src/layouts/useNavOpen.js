import { useState } from 'react'
import { wideLayoutPage } from '../lib/wideLayoutPage'

/**
 * Whether the sidebar is out.
 *
 * Out by default on a screen wide enough for it to sit beside the page. And
 * arriving at the gallery, an album or a person folds it away
 * (lib/wideLayoutPage); it then stays however the reader leaves it until they
 * arrive somewhere new.
 */
export function useNavOpen(pathname) {
  const [navOpen, setNavOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 900,
  )
  // Adjusted during render — React's pattern for state that follows a prop,
  // and one render cheaper than an effect.
  const widePage = wideLayoutPage(pathname)
  const [seenPage, setSeenPage] = useState(null)
  if (widePage !== seenPage) {
    setSeenPage(widePage)
    if (widePage) setNavOpen(false)
  }
  return [navOpen, setNavOpen]
}
