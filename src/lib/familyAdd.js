import { addRelationship, createPerson } from './api'
import { displayName } from './people'

/**
 * Adding a family member (ui/family/AddFamilyMember): what the answers mean,
 * as a list of steps each with the sentence the dialog shows ("What this will
 * do") and the change it makes. One list for both, so what the reader is told
 * is exactly what gets saved.
 *
 * `person` is whose page it is; `relatives` is /people/{id}/relatives; `a` is
 * the dialog's answers. A step is { kind, text, op }:
 *   kind  'create' | 'link', for the icon
 *   op    { type: 'create', ref, body }  — a new person, known later as `ref`
 *         { type: 'relate', from, rel_type, to, extra } — `from`/`to` are an
 *         id, or { ref } for somebody created earlier in the same list
 *
 * Every link is a graph edge the api already knows (PARENT_OF, MARRIED_TO),
 * written one at a time through the ordinary endpoints, so each lands in the
 * history and can be undone like any other edit.
 */

const word = (sex, f, m, n) => (sex === 'female' ? f : sex === 'male' ? m : n)
const named = p => !!p && (p.isNew ? !!p.name?.trim() : !!p.id)
const nameOf = p => (p.isNew ? p.name.trim() : displayName(p))
const idOf = (p, ref) => (p.isNew ? { ref } : p.id)

/** A new person's facts, as the create endpoint takes them. */
function createStep(p, ref, facts = {}) {
  const living = facts.living || 'yes'
  const body = {
    name: p.name.trim(),
    sex: facts.sex || null,
    // "Not sure" stays living: the record says nothing it doesn't know.
    is_living: living !== 'no',
    birth_date: facts.born?.trim() || null,
    death_date: living === 'no' ? facts.died?.trim() || null : null,
  }
  const bits = [
    living === 'no' ? 'passed' : living === 'yes' ? 'living' : null,
    body.birth_date && `born ${body.birth_date}`,
    body.death_date && `passed ${body.death_date}`,
  ].filter(Boolean)
  return {
    kind: 'create',
    text: `Add ${body.name} to the family${bits.length ? ` (${bits.join(', ')})` : ''}`,
    op: { type: 'create', ref, body },
  }
}

const relate = (text, from, rel_type, to, extra) => ({ kind: 'link', text, op: { type: 'relate', from, rel_type, to, extra } })

/** How a marriage stands, as the api stores it. */
function marriageExtra(how) {
  if (how === 'ended') return { ended: true, ended_reason: 'divorce' }
  if (how === 'widowed') return { ended: true, ended_reason: 'death' }
  return undefined
}
const MARRIAGE_WORDS = { married: 'were married', ended: 'were married; it ended', widowed: 'were married until one passed' }

export function planFamilyAdd(person, relatives, a) {
  const parents = relatives?.parents || []
  if (a.relation === 'parent' && !parents.length) return planParentPair(person, a)
  if (!a.relation || !named(a.who)) return []

  const me = displayName(person)
  const who = a.who
  const them = nameOf(who)
  const sex = who.isNew ? a.sex : who.sex
  const whoId = idOf(who, 'who')
  const steps = who.isNew ? [createStep(who, 'who', a)] : []

  if (a.relation === 'child') {
    steps.push(relate(`${them} is ${me}'s ${word(sex, 'daughter', 'son', 'child')}`, person.id, 'child', whoId))
    const op = a.otherParent
    if (op && op !== 'unknown' && named(op)) {
      if (op.isNew) steps.push(createStep(op, 'otherParent'))
      steps.push(relate(`${nameOf(op)} is their other parent`, idOf(op, 'otherParent'), 'child', whoId))
    }
  }

  if (a.relation === 'parent') {
    const role = word(sex, 'mother', 'father', 'parent')
    steps.push(relate(`${them} is ${me}'s ${role}`, person.id, 'parent', whoId))
    const other = parents[0]
    const how = a.marriedToOther || 'married'
    if (other && MARRIAGE_WORDS[how]) {
      steps.push(relate(`${them} and ${displayName(other)} ${MARRIAGE_WORDS[how]}`, other.id, 'spouse', whoId, marriageExtra(how)))
    }
    for (const s of (relatives?.siblings || []).filter(s => a.alsoParentOf?.has(s.id))) {
      steps.push(relate(`…and ${role} of ${displayName(s)}`, s.id, 'parent', whoId))
    }
  }

  if (a.relation === 'sibling') {
    const shared = !a.sharedParents || a.sharedParents === 'both' ? parents : parents.filter(p => p.id === a.sharedParents)
    const half = shared.length < parents.length ? 'half-' : ''
    steps.push({ kind: 'link', text: `${them} is ${me}'s ${half}${word(sex, 'sister', 'brother', 'sibling')}` })
    for (const p of shared) steps.push(relate(`${displayName(p)} is their parent too`, p.id, 'child', whoId))
  }

  if (a.relation === 'spouse') {
    const how = a.marriage || 'married'
    const said = how === 'married' ? 'are married' : MARRIAGE_WORDS[how]
    steps.push(relate(`${me} and ${them} ${said}`, person.id, 'spouse', whoId, marriageExtra(how)))
    for (const c of (relatives?.children || []).filter(c => a.alsoParentOf?.has(c.id))) {
      steps.push(relate(`${them} is ${displayName(c)}'s parent too`, whoId, 'child', c.id))
    }
  }

  return steps
}

/** Both parents of somebody with none recorded (ui/family/ParentPair). */
function planParentPair(person, a) {
  const me = displayName(person)
  const steps = []
  const slots = [['mother', 'female', a.mother, a.motherFacts], ['father', 'male', a.father, a.fatherFacts]]
  for (const [role, sex, who, facts] of slots) {
    if (!named(who)) continue
    if (who.isNew) steps.push(createStep(who, role, { ...facts, sex }))
    steps.push(relate(`${nameOf(who)} is ${me}'s ${role}`, person.id, 'parent', idOf(who, role)))
  }
  const how = a.parentsMarried || 'married'
  if (named(a.mother) && named(a.father) && MARRIAGE_WORDS[how]) {
    steps.push(relate(`${nameOf(a.mother)} and ${nameOf(a.father)} ${MARRIAGE_WORDS[how]}`,
      idOf(a.mother, 'mother'), 'spouse', idOf(a.father, 'father'), marriageExtra(how)))
  }
  return steps
}

/** Whether the answers are enough to save. */
export function readyToAdd(relatives, a) {
  const parents = (relatives?.parents || []).length
  if (a.relation === 'parent' && !parents) return named(a.mother) || named(a.father)
  // A third parent is a step-parent, added as a spouse (the dialog says so);
  // a sibling is linked through parents, so there must be one to share.
  if (a.relation === 'parent' && parents >= 2) return false
  if (a.relation === 'sibling' && !parents) return false
  return !!a.relation && named(a.who)
}

/**
 * Make the changes, in order. Somebody new is created before anything links
 * to them, and their id is handed on to the steps that do. Stops at the first
 * failure and says how far it got, so the dialog can tell the reader.
 */
export async function runFamilyAdd(steps, api = { createPerson, addRelationship }) {
  const ids = {}
  const resolve = x => (typeof x === 'string' ? x : ids[x.ref])
  let done = 0
  try {
    for (const { op } of steps) {
      if (op?.type === 'create') ids[op.ref] = (await api.createPerson(op.body)).id
      else if (op?.type === 'relate') {
        await api.addRelationship(resolve(op.from), { rel_type: op.rel_type, target_id: resolve(op.to), ...op.extra })
      }
      done += 1
    }
  } catch (error) {
    return { ok: false, done, error }
  }
  return { ok: true, done }
}
