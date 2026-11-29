import { useMe } from '../contexts/MeContext'
import { can } from './can'

/**
 * What this viewer may do with faces in a photo — one flag per button
 * (decided with Stephen 2026-11-29). Before sessions, all the owner's
 * (isAdmin as the legacy answer). The api checks every one again.
 *
 *   tag         name a face                      CAN_TAG_FACES
 *   confirm     ✓ on the recognizer's guess       CAN_CONFIRM_FACE_GUESSES (or tagging)
 *   reject      ✗ on a guess                      CAN_REJECT_FACE_GUESSES
 *   seeGuesses  see "Is this …?" at all           CAN_SEE_FACE_GUESSES
 *   dismiss     dismiss / bring back a face       CAN_DISMISS_FACES
 *   untag(p)    remove p's tag: anyone's, or only  CAN_UNTAG_ANY_FACE /
 *               tags this viewer made              CAN_UNTAG_OWN_FACES
 *   addPeople   make a new person while naming    CAN_ADD_PEOPLE
 *   seePeople   names link to person pages        CAN_VIEW_PEOPLE
 */
export function useFacePermissions() {
  const { me, isAdmin } = useMe()
  const has = key => can(me, key, isAdmin)
  const tag = has('CAN_TAG_FACES')
  const any = has('CAN_UNTAG_ANY_FACE')
  const own = has('CAN_UNTAG_OWN_FACES')
  // Who "made" a tag, as the api records it: the account id, or before
  // sessions the email. Tags from before that was recorded count as nobody's.
  const meId = me?.session?.id || me?.email || null
  return {
    tag,
    confirm: tag || has('CAN_CONFIRM_FACE_GUESSES'),
    reject: has('CAN_REJECT_FACE_GUESSES'),
    seeGuesses: has('CAN_SEE_FACE_GUESSES'),
    dismiss: has('CAN_DISMISS_FACES'),
    addPeople: has('CAN_ADD_PEOPLE'),
    seePeople: can(me, 'CAN_VIEW_PEOPLE'),
    untag: p => any || (own && !!meId && (p.tagged_by_all || []).length > 0
      && p.tagged_by_all.every(by => by === meId)),
  }
}
