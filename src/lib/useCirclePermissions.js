import { useMe } from '../contexts/MeContext'

/**
 * What this viewer may do with a circle (decided with Stephen 2026-11-29).
 * Mirrors app/routers/groups.py — the api checks every one again.
 *
 * Each circle flag has a scope: 'all' (every circle), 'made' (circles they
 * started) or 'member' (circles they're in). Circles from before record no
 * starter, so they count as the owner's. Before sessions, the owner's.
 */
export function useCirclePermissions(circle) {
  const { me, isAdmin } = useMe()
  const ents = me?.entitlements
  const owner = me?.session ? !!me.session.is_owner : isAdmin
  const myId = me?.person?.id
  const started = !!circle && !!myId && circle.started_by === myId
  const inIt = !!circle && !!myId && (circle.members || []).some(m => m.id === myId)
  const may = flag => {
    if (owner) return true
    if (!ents || !(flag in ents)) return false
    const scope = ents[flag] || 'all'
    if (scope === 'made') return started
    if (scope === 'member') return inIt
    return true
  }
  return {
    create: owner || (!!ents && 'CAN_CREATE_CIRCLES' in ents),
    edit: may('CAN_EDIT_CIRCLES'),
    remove: may('CAN_DELETE_CIRCLES'),
    members: may('CAN_EDIT_CIRCLE_MEMBERS'),
    // Adding someone to a circle from their person page: whether any circle
    // could take them (the api decides per circle).
    anyMembers: owner || (!!ents && 'CAN_EDIT_CIRCLE_MEMBERS' in ents),
  }
}
