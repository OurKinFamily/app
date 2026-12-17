import {
  BookOpen, CalendarDays, Heart, Images, Notebook, Plane, Trees, Users2,
} from 'lucide-react'
import { can } from '../lib/can'

/** A person's pages, as the sidebar lists them. */
const SECTIONS = [
  { to: 'overview', label: 'Gallery', icon: Images },
  { to: 'biography', label: 'Biography', icon: BookOpen },
  { to: 'circles', label: 'Circles', icon: Users2 },
  { to: 'timeline', label: 'Timeline', icon: CalendarDays },
  { to: 'ancestry', label: 'Ancestry', icon: Trees },
  { to: 'scrapbook', label: 'Scrapbook', icon: Notebook, flag: 'CAN_VIEW_COLLECTIONS' },
  { to: 'travel', label: 'Travel', icon: Plane, flag: 'CAN_VIEW_MAP', also: 'CAN_VIEW_TRAVEL' },   // a map, of a person
  // Someone else's hearts need CAN_VIEW_OTHERS_FAVORITES; your own don't.
  { to: 'favorites', label: 'Favorites', icon: Heart, flag: 'CAN_VIEW_OTHERS_FAVORITES', ownNeedsNoFlag: true },
]

/** The ones this viewer may open, with full addresses. */
export function personSections(id, me) {
  const own = !!me?.person?.id && me.person.id === id
  return SECTIONS
    .filter(s => !s.flag || (s.ownNeedsNoFlag && own)
      || (can(me, s.flag) && (!s.also || can(me, s.also))))
    .map(s => ({ to: `/people/${id}/${s.to}`, label: s.label, icon: s.icon }))
}
