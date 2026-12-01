/**
 * Pages that want the whole width: the gallery, one album, one person. Opening
 * one folds the sidebar away (Layout) — they are walls of photographs, and the
 * rail is 216px of them.
 *
 * Returns a key naming the page, or null for every other page. The key is what
 * Layout watches, not the raw path, so moving around *inside* one of these —
 * opening a photo, switching a person's tabs — doesn't fold the rail again
 * after somebody has opened it on purpose. Only arriving at a new one does.
 */
export function wideLayoutPage(pathname) {
  if (pathname === '/' || pathname.startsWith('/photo/')) return 'gallery'
  const m = pathname.match(/^\/(albums|people)\/([^/]+)/)
  return m ? `${m[1]}/${m[2]}` : null
}
