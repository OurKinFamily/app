import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { discardVersions, findMarks, restoreStatus, startRestore } from '../../../src/lib/restoreApi'
import { useRestoreFlow } from '../../../src/lib/useRestoreFlow'

vi.mock('../../../src/lib/restoreApi')

const ITEM = { path: 'archive/1951/x.jpg', width: 1000, height: 700 }
const NONE = { state: 'none', versions: [] }
const RUNNING = { state: 'running', versions: [] }
const DONE = { state: 'done', versions: [{ name: 'repaired', url: '/r' }] }
const FOUND = { damage_url: '/d', faces_url: '/f' }

function setup(over = {}) {
  const props = { item: ITEM, year: '1951', onRestoreApply: vi.fn().mockResolvedValue(), onDone: vi.fn(), ...over }
  const hook = renderHook(() => useRestoreFlow(props))
  const run = (name, ...args) => act(async () => { await hook.result.current[name](...args) })
  return { ...props, ...hook, run, now: () => hook.result.current }
}
const tick = () => act(async () => { await vi.advanceTimersByTimeAsync(1500) })

beforeEach(() => {
  vi.useFakeTimers()
  vi.resetAllMocks()
  restoreStatus.mockResolvedValue(NONE)
  findMarks.mockResolvedValue(FOUND)
  startRestore.mockResolvedValue(RUNNING)
  discardVersions.mockResolvedValue(null)
})
afterEach(() => vi.useRealTimers())

describe('useRestoreFlow', () => {
  describe('opening', () => {
    it('asks what to do, with the year filled in', async () => {
      const s = setup()
      await s.run('open')
      expect(s.now().step).toBe('ask')
      expect(s.now().job).toEqual({ steps: ['repair', 'color'], colors: '1951' })
    })

    it('leaves the colors empty when the year isn’t known', async () => {
      const s = setup({ year: undefined })
      await s.run('open')
      expect(s.now().job.colors).toBe('')
    })

    it.each([['still being made', RUNNING], ['nobody decided on', DONE]])('picks up versions %s', async (_, earlier) => {
      restoreStatus.mockResolvedValue(earlier)
      const s = setup()
      await s.run('open')
      expect(s.now().step).toBe('results')
      expect(s.now().status).toEqual(earlier)
    })
  })

  describe('checking before it starts', () => {
    it.each([
      [['repair', 'color'], { damage: true, faces: false }, 'mark'],
      [['repair', 'sharpen'], { damage: true, faces: true }, 'mark'],
      [['sharpen'], { damage: false, faces: true }, 'protect'],
    ])('for %j looks for %j', async (steps, looking, step) => {
      const s = setup()
      await s.run('choose', { steps, colors: '' })
      expect(findMarks).toHaveBeenCalledWith(ITEM, looking)
      expect(s.now().step).toBe(step)
      expect(s.now().found).toEqual(FOUND)
      expect(startRestore).not.toHaveBeenCalled()
    })

    it('goes straight to work when only adding color', async () => {
      const s = setup()
      await s.run('choose', { steps: ['color'], colors: '1951' })
      expect(findMarks).not.toHaveBeenCalled()
      expect(startRestore).toHaveBeenCalledWith(ITEM, { steps: ['color'], colors: '1951' })
      expect(s.now().step).toBe('results')
    })

    it('goes back to the question when looking fails', async () => {
      findMarks.mockRejectedValue(new Error('not installed'))
      const s = setup()
      await s.run('choose', { steps: ['repair'], colors: '' })
      expect(s.now().step).toBe('ask')
      expect(s.now().error).toBe('not installed')
      await s.run('back')
      expect(s.now().error).toBeNull()
    })

    it('starts once the damage is checked', async () => {
      const s = setup()
      await s.run('choose', { steps: ['repair'], colors: '' })
      await s.run('useMarks', 'data:marks')
      expect(startRestore).toHaveBeenCalledWith(ITEM, { steps: ['repair'], colors: '', marks: 'data:marks' })
    })

    // The one mistake sharpening must not make is redrawing a face.
    it('never sharpens before the faces are checked', async () => {
      const s = setup()
      await s.run('choose', { steps: ['repair', 'sharpen'], colors: '' })
      await s.run('useMarks', 'data:marks')
      expect(s.now().step).toBe('protect')
      expect(startRestore).not.toHaveBeenCalled()
      await s.run('useProtect', 'data:faces')
      expect(startRestore).toHaveBeenCalledWith(ITEM, {
        steps: ['repair', 'sharpen'], colors: '', marks: 'data:marks', protect: 'data:faces',
      })
    })

    it.each([
      ['a large scan', { ...ITEM, height: 2501 }, true],
      ['a smaller one', { ...ITEM, width: 2500 }, false],
      ['one of unknown size', { path: 'x' }, false],
      ['no photo', undefined, false],
    ])('knows whether %s is too large to sharpen', (_, item, tooLarge) => {
      expect(setup({ item }).now().tooLarge).toBe(tooLarge)
    })
  })

  describe('filling a missing piece', () => {
    const FILLED = { state: 'done', versions: [{ name: 'filled1', url: '/1' }] }
    const HOLE = { steps: ['fill'], text: 'his shoulder', marks: 'data:hole' }

    it('finds the faces, then asks for the hole', async () => {
      const s = setup()
      await s.run('openFill')
      expect(findMarks).toHaveBeenCalledWith(ITEM, { damage: false, faces: true, tight: true })
      expect(s.now().step).toBe('hole')
      expect(s.now().remark).toBeUndefined()
      await s.run('useHole', 'data:hole', 'his shoulder')
      expect(startRestore).toHaveBeenCalledWith(ITEM, HOLE)
      expect(s.now().step).toBe('results')
    })

    it('says why when the faces can’t be found', async () => {
      findMarks.mockRejectedValue(new Error('not installed'))
      const s = setup()
      await s.run('openFill')
      expect(s.now().step).toBe('finding')
      expect(s.now().error).toBe('not installed')
    })

    it('picks up versions from before a reload, and can make more of them', async () => {
      restoreStatus.mockResolvedValue(FILLED)
      const s = setup()
      await s.run('open')      // even from the other button
      expect(s.now().filling).toBe(true)
      expect(s.now().remark).toBeUndefined()
      await s.run('more')
      expect(startRestore).toHaveBeenCalledWith(ITEM, { steps: ['fill'], more: true })
    })

    it('doesn’t look for faces when there are versions to choose from', async () => {
      restoreStatus.mockResolvedValue(FILLED)
      const s = setup()
      await s.run('openFill')
      expect(s.now().step).toBe('results')
      expect(findMarks).not.toHaveBeenCalled()
    })

    it('can change the marks, or leave them and go back to the versions', async () => {
      startRestore.mockResolvedValue(FILLED)
      const s = setup()
      await s.run('openFill')
      await s.run('useHole', 'data:hole', 'his shoulder')
      await s.run('remark')
      expect(s.now().step).toBe('hole')
      expect(s.now().job).toEqual(HOLE)
      await s.run('leaveHole')
      expect(s.now().step).toBe('results')
      expect(discardVersions).not.toHaveBeenCalled()
    })

    it('keeps the versions on screen when the marks can’t be changed', async () => {
      startRestore.mockResolvedValue(FILLED)
      const s = setup()
      await s.run('openFill')
      await s.run('useHole', 'data:hole', 'his shoulder')
      findMarks.mockRejectedValue(new Error('busy'))
      await s.run('remark')
      expect(s.now().step).toBe('results')
      expect(s.now().error).toBe('busy')
    })

    it('closes when there is nothing to go back to', async () => {
      const s = setup()
      await s.run('openFill')
      await s.run('leaveHole')
      expect(s.now().step).toBeNull()
    })
  })

  describe('while it works', () => {
    it('keeps asking until it is finished', async () => {
      const s = setup()
      await s.run('choose', { steps: ['color'], colors: '' })
      expect(s.now().running).toBe(true)
      restoreStatus.mockResolvedValueOnce({ ...RUNNING }).mockResolvedValueOnce(DONE)
      await tick()
      expect(s.now().running).toBe(true)
      await tick()
      expect(s.now().running).toBe(false)
      expect(s.now().status).toEqual(DONE)
      await tick()
      expect(restoreStatus).toHaveBeenCalledTimes(2)
    })

    it('asks again after a missed answer', async () => {
      const s = setup()
      await s.run('choose', { steps: ['color'], colors: '' })
      restoreStatus.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(DONE)
      await tick()
      expect(s.now().error).toBeNull()
      await tick()
      expect(s.now().status).toEqual(DONE)
    })

    it.each([['an answer', p => p.resolve(DONE)], ['a failure', p => p.reject(new Error('late'))]])(
      'ignores %s that arrives after leaving', async (_, settle) => {
        const s = setup()
        await s.run('choose', { steps: ['color'], colors: '' })
        const late = {}
        restoreStatus.mockReturnValueOnce(new Promise((resolve, reject) => Object.assign(late, { resolve, reject })))
        await tick()
        await s.run('close')
        await act(async () => { settle(late) })
        expect(s.now().status).toBeNull()
      })
  })

  describe('deciding', () => {
    it('makes more in color without starting over', async () => {
      const s = setup()
      await s.run('choose', { steps: ['color'], colors: 'green sofa' })
      await s.run('more')
      expect(startRestore).toHaveBeenLastCalledWith(ITEM, { steps: ['color'], colors: 'green sofa', more: true })
    })

    it('keeps one, at the contrast chosen', async () => {
      const s = setup()
      await s.run('open')
      await s.run('keep', 'sharpened', 75)
      expect(s.onRestoreApply).toHaveBeenCalledWith(ITEM, 'sharpened', 75)
      expect(s.onDone).toHaveBeenCalled()
      expect(s.now().step).toBeNull()
    })

    it('copes when nobody is listening for the finish', async () => {
      const s = setup({ onDone: undefined })
      await s.run('keep', 'repaired', 50)
      expect(s.now().error).toBeNull()
    })

    it('leaves the versions there when keeping one fails', async () => {
      restoreStatus.mockResolvedValue(DONE)
      const s = setup({ onRestoreApply: vi.fn().mockRejectedValue(new Error('read-only')) })
      await s.run('open')
      await s.run('keep', 'repaired', 50)
      expect(s.now().step).toBe('results')
      expect(s.now().error).toBe('read-only')
      expect(s.now().busy).toBe(false)
    })

    it('throws them all away', async () => {
      const s = setup()
      await s.run('open')
      await s.run('close')
      expect(discardVersions).toHaveBeenCalledWith(ITEM)
      expect(s.now().step).toBeNull()
    })
  })
})
