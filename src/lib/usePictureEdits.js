import { useMe } from '../contexts/MeContext'
import { can } from './can'

/**
 * Which picture tools this viewer gets in the lightbox.
 *
 * Each its own flag — and all of them need the archive to be writable here:
 * a deployed container mounts /photos read-only, and offering a button that
 * can only fail is worse than not offering it. Before sessions they were the
 * owner's alone (isAdmin as the legacy answer).
 */
export function usePictureEdits() {
  const { me, isAdmin } = useMe()
  const writable = me?.can_edit_media ?? false
  const may = key => writable && can(me, key, isAdmin)
  return {
    rotate: may('CAN_ROTATE'),
    crop: may('CAN_CROP'),
    tone: may('CAN_ADJUST_TONE'),
    repair: may('CAN_REPAIR_PHOTOS'),
    original: may('CAN_RESTORE_ORIGINAL'),
    remove: may('CAN_DELETE_PHOTOS'),
  }
}
