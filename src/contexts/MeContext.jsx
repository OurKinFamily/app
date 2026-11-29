/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { NAV } from '../layouts/nav'
import { pageFlag, visiblePages } from '../lib/pages'
import { can } from '../lib/can'

const MeContext = createContext({
  isAdmin: false, me: null, loading: true,
})

export function MeProvider({ children }) {
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)

  // Two questions, asked together. /admin/me is the old answer (who, by email
  // — Cloudflare Access or the dev fallback). /auth/me answers only for a real
  // signed-in session, and brings `entitlements`. When it does, those decide
  // which pages exist for this person (me.entitlements); when it doesn't
  // (Cloudflare visitors, local dev without signing in) the old email rules
  // still apply, until Access is switched off.
  useEffect(() => {
    const json = url => fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null)
    Promise.all([json('/api/admin/me'), json('/api/auth/me')]).then(([legacy, session]) => {
      setMe(legacy || session ? { ...legacy, ...(session ? { entitlements: session.entitlements, session } : {}) } : null)
      setLoading(false)
    })
  }, [])

  const isAdmin = me?.is_admin ?? false
  // Whose perspective relationship lines are computed from — the logged-in
  // family member's own node.
  const viewerPersonId = me?.person?.id || null
  // Whether the archive can be changed from here at all. The deployed
  // containers mount /photos read-only — on purpose, it is what stands between
  // a bug and 150,000 files that exist nowhere else — so rotate, crop, tone
  // and restore only work against a local archive. The server answers by
  // testing the mount rather than by carrying a flag, and the controls are
  // hidden rather than offered and then failing.
  const canEditMedia = isAdmin && (me?.can_edit_media ?? false)

  return (
    <MeContext.Provider value={{ isAdmin, canEditMedia, me, loading, viewerPersonId }}>
      {children}
    </MeContext.Provider>
  )
}

export const useMe = () => useContext(MeContext)
export const useIsAdmin = () => useContext(MeContext).isAdmin
export const useCanEditMedia = () => useContext(MeContext).canEditMedia
/** May the viewer do KEY (a CAN_* flag)? See lib/can.js. */
export const useCan = (key, legacy) => can(useContext(MeContext).me, key, legacy)

// Where "home" is for the current user: gallery viewers land on the gallery;
// family members land on their own person page (or the People list if their
// email isn't mapped to a person yet). Signed in with a session, it's the same
// idea decided by page entitlements — and if no page is open to them at all,
// the no-access page says so rather than bouncing between pages they can't see.
export function homePath(me) {
  const ents = me?.entitlements
  if (ents) {
    if (pageFlag('Gallery') in ents) return '/'
    if (pageFlag('People') in ents && me?.person?.id) return `/people/${me.person.id}/overview`
    const first = visiblePages(NAV, ents)[0]?.items[0]
    return first ? first.to : '/auth/no-access'
  }
  if (me?.can_see_gallery) return '/'
  if (me?.person?.id) return `/people/${me.person.id}/overview`
  return '/people'
}
