import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { GalleryPage } from './GalleryPage'
import { useMe } from '../contexts/MeContext'
import { getPerson } from '../lib/api'

/**
 * Photos of you and one other person, together (issue #134): the gallery
 * filtered to photos with BOTH of you in them. Its own address so opening a
 * photo keeps the filter. Scope still applies.
 */
export function TogetherPage() {
  const { id } = useParams()
  const { me } = useMe()
  const mine = me?.person?.id
  const [person, setPerson] = useState(null)
  useEffect(() => {
    let live = true
    getPerson(id).then(p => { if (live) setPerson(p) }).catch(() => {})
    return () => { live = false }
  }, [id])
  const ids = [mine, id].filter(Boolean).map(encodeURIComponent).join(',')
  return (
    <GalleryPage
      key={ids}
      title={person?.name ? `You and ${person.name}` : 'Photos together'}
      params={`person_ids=${ids}&min_confidence=all`}
      basePath={`/together/${id}`}
      emptyMessage="No photographs of the two of you together yet."
    />
  )
}
