/**
 * The family chips on the Family and Scrapbooks pages: which part of the
 * signed-in person's family to show, counted in marriage steps (their own
 * marriage is free). The api works each out (app.auth.scope.family_tiers) and
 * only ever narrows what the viewer's scope already allows. Extended is the
 * default (Stephen, 2026-11-29). [key, label, hover hint]
 */
export const FAMILY_FILTERS = [
  ['immediate', 'Immediate family', 'Parents, grandparents, spouse, children, grandchildren, siblings, and their spouses'],
  ['extended', 'Extended family', 'Blood relatives of you and your spouse, and their spouses'],
  ['marriage1', '+ marriage, 1 step', 'Also the immediate family of everyone who married in'],
  ['marriage', '+ marriage, all steps', 'Anyone joined by blood or marriage, however far'],
  ['all', 'Everyone', 'Everyone you can see'],
]
export const DEFAULT_FAMILY = 'extended'
