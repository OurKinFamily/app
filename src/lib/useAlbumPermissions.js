import { useMe } from '../contexts/MeContext'
import { visibilityOf } from './albumVisibility'

/**
 * What this viewer may do with albums (decided with Stephen 2026-11-29).
 * Mirrors app/routers/albums.py — the api checks every one again.
 *
 * Each album flag has a scope: 'made' (their own albums only) or 'all' (any
 * album they can see — shared ones, and their own private ones). Private is
 * its maker's and the owner's. Sharing or making private needs no flag: it's
 * the maker's own album (or the owner's say). Before sessions, the owner's.
 */
export function useAlbumPermissions(album) {
  const { me, isAdmin } = useMe()
  const ents = me?.entitlements
  const owner = me?.session ? !!me.session.is_owner : isAdmin
  const scopeOf = flag => {
    // No session: the owner (isAdmin) is answered above as `owner`; anyone else, nothing.
    if (!ents) return null
    return flag in ents ? (ents[flag] || 'all') : null
  }
  const mine = !!album && !!me?.person?.id && album.created_by_id === me.person.id
  const may = flag => {
    if (owner) return true
    const scope = scopeOf(flag)
    if (scope === 'made') return mine
    // 'all' = any album they can see. The api only sends albums they can see,
    // so a shared one listed here is one they're in.
    return scope === 'all' && (!album || mine || visibilityOf(album) !== 'private')
  }
  return {
    create: owner || scopeOf('CAN_CREATE_ALBUMS') != null,
    edit: may('CAN_EDIT_ALBUMS'),
    remove: may('CAN_DELETE_ALBUMS'),
    addPhotos: may('CAN_ADD_TO_ALBUMS'),
    share: owner || mine,
    // For lists: whether this album is one they could add photos to.
    canAddTo: a => owner || (scopeOf('CAN_ADD_TO_ALBUMS') === 'made'
      ? a.created_by_id === me?.person?.id
      : scopeOf('CAN_ADD_TO_ALBUMS') === 'all'),
  }
}
