import { useMe } from '../contexts/MeContext'
import { can } from './can'

/**
 * What this viewer may change about people — one flag per kind of change
 * (decided with Stephen 2026-11-29). Seeing is one flag, CAN_VIEW_PEOPLE,
 * checked by the page gate. Before sessions, all the owner's (isAdmin as
 * the legacy answer). The api checks every one again.
 *
 * `owner` is for what is the owner's alone, never grantable: making a
 * biography private.
 */
export function usePersonPermissions() {
  const { me, isAdmin } = useMe()
  const has = key => can(me, key, isAdmin)
  return {
    add: has('CAN_ADD_PEOPLE'),
    facts: has('CAN_EDIT_PEOPLE'),
    relationships: has('CAN_EDIT_RELATIONSHIPS'),
    connections: has('CAN_EDIT_CONNECTIONS'),
    biography: has('CAN_EDIT_BIOGRAPHIES'),
    portrait: has('CAN_SET_PORTRAIT'),
    lifeStages: has('CAN_EDIT_LIFE_STAGES'),
    addLifeFacts: has('CAN_ADD_FACTS'),
    editLifeFacts: has('CAN_EDIT_FACTS'),
    deleteLifeFacts: has('CAN_DELETE_FACTS'),
    owner: me?.session ? !!me.session.is_owner : isAdmin,
  }
}
