import { useParams } from 'react-router-dom'
import { GalleryPage } from './GalleryPage'
import { useGroup } from '../lib/useGroup'

/**
 * The gallery, narrowed to one circle (Stephen, 2026-11-29): every photo with
 * any of its members in it. Its own address, like Favorites, so opening a
 * photo keeps the filter. The api checks the viewer may see the circle, and
 * their scope still applies.
 */
export function CirclePhotosPage() {
  const { id } = useParams()
  const { group } = useGroup(id)
  return (
    <GalleryPage
      key={id}
      title={group?.name ? `${group.name} — photos` : 'Circle photos'}
      params={`circle_id=${encodeURIComponent(id)}&min_confidence=all`}
      basePath={`/circles/${id}/photos`}
      emptyMessage="Nobody in this circle is in any photographs yet."
    />
  )
}
