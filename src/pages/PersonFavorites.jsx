import { useOutletContext } from 'react-router-dom'
import { GalleryPage } from './GalleryPage'

/**
 * The photographs this person has hearted.
 *
 * The Favorites page asked about somebody else — the same gallery, filtered
 * by `favorites_of` instead of "mine". The api allows it for your own Person,
 * or with CAN_VIEW_OTHERS_FAVORITES; PersonPage shows the tab on the same
 * terms, so nobody is offered a tab that would only refuse them.
 */
export function PersonFavorites() {
  const { person } = useOutletContext()
  const first = (person.known_as || person.name || '').split(' ')[0]
  return (
    <GalleryPage
      // Keyed by person: switching people must not keep the last one's grid.
      key={person.id}
      title={first ? `${first}'s favorites` : 'Favorites'}
      params={`favorites_of=${encodeURIComponent(person.id)}&min_confidence=all`}
      basePath={`/people/${person.id}/favorites`}
      emptyMessage={first ? `${first} hasn't hearted any photos yet.` : 'No favorites yet.'}
    />
  )
}
