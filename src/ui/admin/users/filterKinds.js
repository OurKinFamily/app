import { Calendar, CircleDot, EyeOff, Users, UsersRound } from 'lucide-react'

/** The kinds of visibility filter, in the order the picker offers them. */
export const KINDS = [
  { kind: 'people', icon: Users, title: 'Only these people',
    hint: 'Photos of the people you pick. Nobody else exists for them.' },
  { kind: 'relative', icon: UsersRound, title: 'Someone and their family',
    hint: 'One person plus their parents, partner, children and siblings — follows the tree as it grows.' },
  { kind: 'circles', icon: CircleDot, title: 'People in their circles',
    hint: 'Anyone who shares a circle with them, and photos of those people. Follows the circles as they change.' },
  { kind: 'never', icon: EyeOff, title: 'Never these people',
    hint: 'Hides them completely, and every photo they appear in. Beats any other filter.' },
  { kind: 'date', icon: Calendar, title: 'Only certain years',
    hint: 'Photos taken between two years. Undated photos are hidden.' },
]

// Stand-in people for the picker while the design settles.
export const PEOPLE = ['Bill Ward', 'Susan Ward', 'Holly R Ward', 'Austen S C Ward', 'Christian C Ward',
  'Juniper Ward', 'Maggie Ward', 'Andrew Tachovsky', 'Eli Tachovsky', 'Owen Tachovsky',
  'Cayce Ward Young', 'Amelia Rose Young', 'David J. Young', 'Patty Forrence', 'Dorothy Chooljian']

