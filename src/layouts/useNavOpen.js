import { useState } from 'react'
import { wideLayoutPage } from '../lib/wideLayoutPage'

/**
 * Whether the sidebar is out.
 *
 * Out by default on a screen wide enough for it to sit beside the page.
 * Arriving at the gallery, favorites or an album folds it away
 * (lib/wideLayoutPage). Arriving at a person brings it out, because it lists
 * that person's pages, except on a phone, where it would cover them. It then
 * stays however the reader leaves it until they arrive somewhere new.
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
    if (widePage) setNavOpen(widePage.startsWith('people/') && window.innerWidth >= 900)
  }
  return [navOpen, setNavOpen]
}
