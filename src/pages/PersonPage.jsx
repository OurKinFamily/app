import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft, Images, Menu } from 'lucide-react'
import { PersonHero } from '../ui/PersonHero'
import { LoadingDots } from '../ui/LoadingDots'
import { AvatarPicker } from '../components/AvatarPicker'
import { getPerson, getPhotos, getRelatives } from '../lib/api'
import { useMe } from '../contexts/MeContext'
import { usePersonPermissions } from '../lib/usePersonPermissions'
import { can } from '../lib/can'
import { personSections } from '../layouts/personNav'
import { C } from '../ui/tokens'

/**
 * One person: the shell their pages hang from. The sidebar lists them
 * (layouts/SideNav); the code calls them tabs, which they once were.
 *
 * It hands its tabs exactly the outlet context v1's page did — person,
 * setPerson, relatives, reloadRelatives, editing, setEditing — which is what
 * lets all eight work here from the first day, reskinned or not. Ported tabs
 * come out of the legacy panel one at a time without this file changing.
 *
 * The hero renders here rather than in any tab, so moving between tabs swaps
 * only what is below it. The mosaic it draws is keyed on the person id alone:
 * a tab editing a fact calls setPerson, and if that were a dependency the
 * photographs would be refetched and the hero would visibly reshuffle.
 */

const IMAGE = /\.(jpe?g|png|heic|heif|webp)$/i

/**
 * A fresh page per person. Going from someone's page straight to another's
 * (the header avatar, a relative's name) keeps the same route, so React kept
 * this component and its state — half the page showed the new person and half
 * the old (bug, 2026-11-29). Keyed on the id, everything starts over.
 */
export function PersonPage() {
  const { id } = useParams()
  return <PersonPageFor key={id} />
}

function PersonPageFor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const may = usePersonPermissions()
  const { me } = useMe()
  const own = !!me?.person?.id && me.person.id === id
  const { pathname } = useLocation()
  const { navShown, openNav, setNamed } = useOutletContext() ?? {}
  const [person, setPerson] = useState(null)
  const [relatives, setRelatives] = useState(null)
  const [photoSet, setPhotoSet] = useState({ forId: null, paths: [] })
  const [editing, setEditing] = useState(false)
  const [avatarPicker, setAvatarPicker] = useState(false)

  const reloadRelatives = useCallback(() => {
    getRelatives(id).then(setRelatives).catch(() => {})
  }, [id])

  useEffect(() => {
    let alive = true
    getPerson(id)
      .then(p => { if (alive) setPerson(p) })
      .catch(() => navigate('/people'))
    getRelatives(id)
      .then(r => { if (alive) setRelatives(r) })
      .catch(() => {})
    return () => { alive = false }
  }, [id, navigate])

  // The sidebar heads its list with the name, and follows an edit to it.
  const name = person?.name
  useEffect(() => { if (name) setNamed?.({ id, name }) }, [id, name, setNamed])

  // The hero mosaic. Fetched once per person — never on a tab change, and
  // never when a tab saves an edit.
  useEffect(() => {
    let alive = true
    getPhotos(id, 100, 0)
      .then(d => {
        if (!alive) return
        setPhotoSet({ forId: id, paths: (d?.paths || []).filter(p => IMAGE.test(p)) })
      })
      .catch(() => {})
    return () => { alive = false }
  }, [id])

  if (!person) return <LoadingDots />

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <button type="button" onClick={() => navigate('/people')} style={backButton}>
          <ArrowLeft size={15} /> People
        </button>
        {/* #134: the photos with both of you in them. Not on your own page. */}
        {!own && me?.person?.id && can(me, 'CAN_VIEW_PHOTOS') && (
          <NavLink to={`/together/${id}`} style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 13px',
            borderRadius: 15, border: `1px solid ${C.border}`, color: C.text, textDecoration: 'none',
            fontSize: 12.5,
          }}>
            <Images size={14} /> See photos with you
          </NavLink>
        )}
      </div>

      <PersonHero
        person={person}
        photos={photoSet.forId === id ? photoSet.paths : []}
        isAdmin={may.portrait}
        onPickAvatar={() => setAvatarPicker(true)}
      />

      {/* Their pages are in the sidebar. When it is folded away, or a drawer on
          a phone, this says which one is open and brings the rest out. */}
      {openNav && !navShown && (
        <button type="button" onClick={openNav} style={sectionButton}>
          <Menu size={16} />
          {personSections(id, me).find(s => pathname.startsWith(s.to))?.label || 'Pages'}
        </button>
      )}

      <Outlet context={{ person, setPerson, relatives, reloadRelatives, editing, setEditing }} />

      {may.portrait && avatarPicker && (
        <AvatarPicker
          person={person}
          onClose={() => setAvatarPicker(false)}
          onSaved={crop => setPerson(p => ({ ...p, avatar: crop }))}
        />
      )}
    </div>
  )
}

const backButton = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  border: 0, background: 'transparent', color: C.muted,
  fontSize: 13, cursor: 'pointer', padding: '4px 0', margin: '4px 0 8px',
}

const sectionButton = {
  display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, padding: '0 16px',
  marginBottom: 18, borderRadius: 18, border: `1px solid ${C.border}`,
  background: 'transparent', color: C.text, fontSize: 14, cursor: 'pointer',
}
