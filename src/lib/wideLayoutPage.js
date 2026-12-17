/**
 * Pages the sidebar reacts to on arrival (useNavOpen). The gallery, favorites
 * and one album want the whole width, so it folds away: they are walls of
 * photographs, and the rail is 216px of them. One person's page brings it out,
 * because it lists that person's pages.
 *
 * Returns a key naming the page, or null for every other page. The key is what
 * Layout watches, not the raw path, so moving around *inside* one of these —
 * opening a photo, switching a person's pages — leaves the rail however
 * somebody last left it. Only arriving at a new one does.
 */
export function wideLayoutPage(pathname) {
  if (pathname === '/' || pathname.startsWith('/photo/')) return 'gallery'
  // Yours and each person's are one page here: switching chips keeps the rail
  // however it was left.
  if (pathname === '/favorites' || pathname.startsWith('/favorites/')) return 'favorites'
  const m = pathname.match(/^\/(albums|people)\/([^/]+)/)
  return m ? `${m[1]}/${m[2]}` : null
}
