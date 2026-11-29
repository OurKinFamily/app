/**
 * Who sees an album, besides its maker and the owner (who always do).
 * Decided with Stephen 2026-11-29; the api's albums router is the rule.
 *
 *   private  nobody else
 *   shared   anyone who appears in at least one of its photos
 *   public   anyone allowed to see albums
 *
 * Albums from before this only say is_private: private, or else public.
 */
export const VISIBILITIES = [
  { value: 'private', label: 'Private', detail: 'Just you' },
  { value: 'shared', label: 'Shared', detail: 'The people in its photos' },
  { value: 'public', label: 'Public', detail: 'Everyone who can see albums' },
]

export function visibilityOf(album) {
  if (!album) return 'private'
  return album.visibility || (album.is_private ? 'private' : 'public')
}

export const visibilityLabel = album => VISIBILITIES.find(v => v.value === visibilityOf(album)).label
