import { describe, expect, it, vi } from 'vitest'
import { planFamilyAdd, readyToAdd, runFamilyAdd } from '../../../src/lib/familyAdd'

const me = { id: 'me', name: 'Stephen Young' }
const mom = { id: 'mom', name: 'Patty Young' }
const dad = { id: 'dad', name: 'Steve Young' }
const wife = { id: 'wife', name: 'Cayce Young' }
const kid = { id: 'kid', name: 'Henry Young' }
const sis = { id: 'sis', name: 'Susan Young' }
const jane = { isNew: true, name: 'Jane Smith' }

const ops = steps => steps.map(s => s.op).filter(Boolean)
const texts = steps => steps.map(s => s.text)

function plan(a, relatives = {}) {
  return planFamilyAdd(me, relatives, a)
}

describe('planFamilyAdd', () => {
  it('plans nothing until it knows how and who', () => {
    expect(plan({})).toEqual([])
    expect(plan({ relation: 'child' })).toEqual([])
    expect(plan({ relation: 'child', who: { isNew: true, name: '  ' } })).toEqual([])
  })

  describe('a new person', () => {
    it('creates them with what was said, before linking to them', () => {
      const steps = plan({ relation: 'child', who: jane, sex: 'female', living: 'no', born: '1950', died: '2011' })
      expect(ops(steps)[0]).toEqual({
        type: 'create', ref: 'who',
        body: { name: 'Jane Smith', sex: 'female', is_living: false, birth_date: '1950', death_date: '2011' },
      })
      expect(texts(steps)[0]).toBe('Add Jane Smith to the family (passed, born 1950, passed 2011)')
      expect(ops(steps)[1]).toMatchObject({ from: 'me', rel_type: 'child', to: { ref: 'who' } })
    })

    it('records "not sure" as living and says nothing about it', () => {
      const [create] = plan({ relation: 'child', who: jane, living: 'unsure' })
      expect(create.op.body.is_living).toBe(true)
      expect(create.text).toBe('Add Jane Smith to the family')
    })

    it('drops a passed date for somebody living', () => {
      const [create] = plan({ relation: 'child', who: jane, living: 'yes', died: '2011' })
      expect(create.op.body.death_date).toBeNull()
      expect(create.text).toBe('Add Jane Smith to the family (living)')
    })
  })

  describe('a child', () => {
    it('links them to both parents when the other is a spouse', () => {
      const steps = plan({ relation: 'child', who: kid, otherParent: wife })
      expect(texts(steps)).toEqual(["Henry Young is Stephen Young's child", 'Cayce Young is their other parent'])
      expect(ops(steps)[1]).toMatchObject({ from: 'wife', rel_type: 'child', to: 'kid' })
    })

    it('says son or daughter when it knows', () => {
      expect(texts(plan({ relation: 'child', who: jane, sex: 'male' }))[1]).toBe("Jane Smith is Stephen Young's son")
    })

    it('creates a new other parent before linking them', () => {
      const other = { isNew: true, isNewPartner: true, name: 'Ann Lee' }
      const o = ops(plan({ relation: 'child', who: kid, otherParent: other }))
      expect(o[1]).toMatchObject({ type: 'create', ref: 'otherParent' })
      expect(o[2]).toMatchObject({ from: { ref: 'otherParent' }, to: 'kid' })
    })

    it('links only the one parent when the other is not known or not chosen yet', () => {
      expect(plan({ relation: 'child', who: kid, otherParent: 'unknown' })).toHaveLength(1)
      expect(plan({ relation: 'child', who: kid, otherParent: { isNewPartner: true } })).toHaveLength(1)
    })
  })

  describe('a parent, when one is already recorded', () => {
    const relatives = { parents: [mom], siblings: [sis] }

    it('marries them to the other parent by default', () => {
      const steps = plan({ relation: 'parent', who: dad }, relatives)
      expect(texts(steps)).toEqual(["Steve Young is Stephen Young's parent", 'Steve Young and Patty Young were married'])
      expect(ops(steps)[1]).toMatchObject({ from: 'mom', rel_type: 'spouse', to: 'dad', extra: undefined })
    })

    it('records a divorce on the marriage', () => {
      const o = ops(plan({ relation: 'parent', who: { ...dad, sex: 'male' }, marriedToOther: 'ended' }, relatives))
      expect(o[1].extra).toEqual({ ended: true, ended_reason: 'divorce' })
    })

    it('needs no brothers and sisters to be recorded', () => {
      expect(plan({ relation: 'parent', who: dad, alsoParentOf: new Set(['sis']) }, { parents: [mom] })).toHaveLength(2)
    })

    it('leaves them unmarried when told so, or unsure', () => {
      expect(plan({ relation: 'parent', who: dad, marriedToOther: 'no' }, relatives)).toHaveLength(1)
      expect(plan({ relation: 'parent', who: dad, marriedToOther: 'unsure' }, relatives)).toHaveLength(1)
    })

    it('makes them parent of the ticked brothers and sisters too', () => {
      const steps = plan({ relation: 'parent', who: { ...dad, sex: 'male' }, marriedToOther: 'no', alsoParentOf: new Set(['sis']) }, relatives)
      expect(texts(steps)[1]).toBe('…and father of Susan Young')
      expect(ops(steps)[1]).toMatchObject({ from: 'sis', rel_type: 'parent', to: 'dad' })
    })
  })

  describe('both parents, when none are recorded', () => {
    it('adds a mother and a father and marries them', () => {
      const steps = plan({
        relation: 'parent',
        mother: jane, motherFacts: { living: 'no', born: '1930' },
        father: dad,
      })
      expect(texts(steps)).toEqual([
        'Add Jane Smith to the family (passed, born 1930)',
        "Jane Smith is Stephen Young's mother",
        "Steve Young is Stephen Young's father",
        'Jane Smith and Steve Young were married',
      ])
      expect(ops(steps)[0].body.sex).toBe('female')
      expect(ops(steps)[3]).toMatchObject({ from: { ref: 'mother' }, rel_type: 'spouse', to: 'dad' })
    })

    it('takes just one when only one is known, with no marriage', () => {
      const steps = plan({ relation: 'parent', father: { isNew: true, name: 'Bob Smith' } })
      expect(texts(steps)).toEqual(['Add Bob Smith to the family (living)', "Bob Smith is Stephen Young's father"])
      expect(ops(steps)[0].body.sex).toBe('male')
    })

    it('records a parents’ divorce, and nothing when they never married', () => {
      const a = { relation: 'parent', mother: mom, father: dad }
      expect(ops(plan({ ...a, parentsMarried: 'ended' }))[2].extra).toEqual({ ended: true, ended_reason: 'divorce' })
      expect(plan({ ...a, parentsMarried: 'no' })).toHaveLength(2)
    })
  })

  describe('a sibling', () => {
    const relatives = { parents: [mom, dad] }

    it('shares both parents by default', () => {
      const steps = plan({ relation: 'sibling', who: { ...sis, sex: 'female' } }, relatives)
      expect(texts(steps)[0]).toBe("Susan Young is Stephen Young's sister")
      expect(ops(steps).map(o => o.from)).toEqual(['mom', 'dad'])
    })

    it('is a half-sibling through one parent', () => {
      const steps = plan({ relation: 'sibling', who: sis, sharedParents: 'dad' }, relatives)
      expect(texts(steps)).toEqual(["Susan Young is Stephen Young's half-sibling", 'Steve Young is their parent too'])
    })
  })

  describe('a spouse', () => {
    it('marries them, and makes them parent of the ticked children', () => {
      const steps = plan({ relation: 'spouse', who: wife, alsoParentOf: new Set(['kid']) }, { children: [kid] })
      expect(texts(steps)).toEqual(['Stephen Young and Cayce Young are married', "Cayce Young is Henry Young's parent too"])
      expect(ops(steps)[1]).toMatchObject({ from: 'wife', rel_type: 'child', to: 'kid' })
    })

    it('records a marriage that ended in death', () => {
      const [step] = plan({ relation: 'spouse', who: wife, marriage: 'widowed' })
      expect(step.text).toBe('Stephen Young and Cayce Young were married until one passed')
      expect(step.op.extra).toEqual({ ended: true, ended_reason: 'death' })
    })
  })
})

describe('readyToAdd', () => {
  it.each([
    [{}, {}, false],
    [{}, { relation: 'child', who: kid }, true],
    [{}, { relation: 'child', who: { isNew: true, name: '' } }, false],
    [{}, { relation: 'parent', father: dad }, true],
    [{}, { relation: 'parent' }, false],
    [{ parents: [mom, dad] }, { relation: 'parent', who: jane }, false],
    [{ parents: [mom] }, { relation: 'parent', who: jane }, true],
    [{}, { relation: 'sibling', who: sis }, false],
    [{ parents: [mom] }, { relation: 'sibling', who: sis }, true],
  ])('with %j and %j says %s', (relatives, a, expected) => {
    expect(readyToAdd(relatives, a)).toBe(expected)
  })

  it('copes with no relatives at all', () => {
    expect(readyToAdd(undefined, { relation: 'child', who: kid })).toBe(true)
  })
})

describe('runFamilyAdd', () => {
  function setupApi() {
    return {
      createPerson: vi.fn(async body => ({ id: `new-${body.name}` })),
      addRelationship: vi.fn(async () => {}),
    }
  }

  it('creates first, then links using the new id', async () => {
    const api = setupApi()
    const steps = plan({ relation: 'spouse', who: jane, marriage: 'ended' })
    const result = await runFamilyAdd(steps, api)
    expect(result).toEqual({ ok: true, done: 2 })
    expect(api.addRelationship).toHaveBeenCalledWith('me', {
      rel_type: 'spouse', target_id: 'new-Jane Smith', ended: true, ended_reason: 'divorce',
    })
  })

  it('skips the steps that only explain', async () => {
    const api = setupApi()
    const steps = plan({ relation: 'sibling', who: sis }, { parents: [mom] })
    expect(await runFamilyAdd(steps, api)).toEqual({ ok: true, done: 2 })
    expect(api.addRelationship).toHaveBeenCalledTimes(1)
  })

  it('stops at the first failure and says how far it got', async () => {
    const api = setupApi()
    api.addRelationship.mockRejectedValueOnce(new Error('nope'))
    const result = await runFamilyAdd(plan({ relation: 'child', who: jane, otherParent: wife }), api)
    expect(result).toMatchObject({ ok: false, done: 1 })
    expect(api.addRelationship).toHaveBeenCalledTimes(1)
  })

  it('uses the real api when none is given', async () => {
    global.fetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }))
    expect(await runFamilyAdd([{ op: { type: 'relate', from: 'a', rel_type: 'child', to: 'b' } }])).toEqual({ ok: true, done: 1 })
    expect(global.fetch).toHaveBeenCalledWith('/api/people/a/relationships', expect.objectContaining({ method: 'POST' }))
  })
})
