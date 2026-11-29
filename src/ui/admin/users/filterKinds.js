import { Calendar, CircleDot, Eye, EyeOff, User, Users, UsersRound } from 'lucide-react'

/**
 * The kinds of visibility rule, in the order the picker offers them.
 *
 * Grants ADD what someone can see — no grants, nothing at all. Restrictions
 * cut down afterwards and always win. `pick` says what the picker asks for:
 * nothing (the rule follows the person), people, or years.
 */
export const KINDS = [
  // Always on for everyone now (Stephen, 2026-11-29), so the picker leaves it
  // out (`always`); kept so any rule saved before still reads right.
  { kind: 'self', effect: 'grant', icon: User, pick: null, title: 'Photos of themself', always: true,
    hint: "Photos they're tagged in." },
  { kind: 'immediate_family', effect: 'grant', icon: UsersRound, pick: null, title: 'Their immediate family',
    hint: 'Them, parents, grandparents, partner, children, grandchildren, siblings, and those relatives’ spouses — follows the tree as it grows.' },
  { kind: 'extended_family', effect: 'grant', icon: UsersRound, pick: null, title: 'Their extended family',
    hint: 'Everyone joined to them by blood or marriage, however far — the whole family tree. Friends only appear in photos with family.' },
  { kind: 'people', effect: 'grant', icon: Users, pick: 'people', title: 'Photos of these people',
    hint: 'Anyone you pick.' },
  { kind: 'circles', effect: 'grant', icon: CircleDot, pick: null, title: 'People in their circles',
    hint: 'Anyone who shares a circle with them. Follows the circles as they change.' },
  { kind: 'everything', effect: 'grant', icon: Eye, pick: null, title: 'Everything',
    hint: 'The whole archive. Restrictions below still apply.' },
  { kind: 'never', effect: 'restrict', icon: EyeOff, pick: 'people', title: 'Never these people',
    hint: 'Hides them completely, and every photo they appear in. Beats every grant.' },
  { kind: 'date', effect: 'restrict', icon: Calendar, pick: 'years', title: 'Only certain years',
    hint: 'Only photos taken between two years. Undated photos are hidden.' },
]

export const kindOf = kind => KINDS.find(k => k.kind === kind) || KINDS[0]

/** How a stored rule reads in the list. */
export function describeFilter(f) {
  const names = (f.people || []).map(p => p.name).join(', ')
  switch (f.kind) {
    case 'people': return `Photos of ${names}`
    case 'never': return `Never: ${names}`
    case 'date':
      return f.date_from && f.date_to ? `Only taken ${f.date_from}–${f.date_to}`
        : f.date_from ? `Only taken ${f.date_from} or later` : `Only taken ${f.date_to} or earlier`
    default: return kindOf(f.kind).title
  }
}
