import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useOptimisticEdits } from '../../../src/lib/useOptimisticEdits'
import { editsFor, withPending, onEditFailed, _reset } from '../../../src/lib/pendingEdits'

const flush = () => new Promise(r => setTimeout(r, 0))
const detail = {
  description: 'old',
  timestamp: { value: '2001-01-01T12:00:00', source: 'exif', confidence: 'low' },
  location: { latitude: 1, longitude: 2, city: 'Old Town' },
  hidden: false,
  people: [{ face_index: 0, id: 'p1', name: 'Henry Young', bbox: {} }],
  unidentified: [{ face_index: 1, bbox: {}, suggestion: { person_id: 'p2', name: 'Margaret Young' } }],
  dismissed: [{ face_index: 2, bbox: {} }],
}

/** Every handler refuses unless told otherwise; failures are collected. */
function setup(handlers = {}) {
  const heard = []
  onEditFailed(m => heard.push(m))
  const fail = () => vi.fn(() => Promise.reject(new Error('500')))
  const h = {
    onAssignFace: fail(), onCreatePerson: fail(), onUnassignFace: fail(),
    onDismissFace: fail(), onRejectGuess: fail(),
    onDescribe: fail(), onRedate: fail(), onRelocate: fail(), onHide: fail(), ...handlers,
  }
  const { result } = renderHook(() => useOptimisticEdits('a.jpg', detail, h))
  const shown = () => withPending(detail, editsFor('a.jpg'))
  return { edits: result.current, h, heard, shown }
}

beforeEach(() => _reset())

describe('useOptimisticEdits', () => {
  it('shows a tag before the save answers', () => {
    const s = setup({ onAssignFace: vi.fn(() => new Promise(() => {})) })
    act(() => { s.edits.onAssignFace({ face_index: 1 }, { id: 'p2' }) })
    expect(s.shown().people.map(p => p.name)).toEqual(['Henry Young', 'Margaret Young'])
  })

  it('returns at once, so the next face can be named straight away', () => {
    const s = setup({ onAssignFace: vi.fn(() => new Promise(() => {})) })
    expect(s.edits.onAssignFace({ face_index: 1 }, { id: 'p2' })).toBeUndefined()
  })

  it('sends the page its own arguments', async () => {
    const s = setup({ onAssignFace: vi.fn(() => Promise.resolve()) })
    await act(async () => { s.edits.onAssignFace({ face_index: 1 }, { id: 'p2' }, { viaGuess: true }); await flush() })
    expect(s.h.onAssignFace).toHaveBeenCalledWith({ face_index: 1 }, { id: 'p2' }, { viaGuess: true })
  })

  it.each([
    ['onAssignFace', [{ face_index: 1 }, { id: 'p2' }], "Couldn't tag Margaret Young — put back"],
    ['onAssignFace', [{ face_index: 2 }, { id: 'p9' }], "Couldn't tag that face — put back"],
    ['onCreatePerson', [{ face_index: 1 }, 'Cousin Ed'], "Couldn't add Cousin Ed — put back"],
    ['onUnassignFace', [{ face_index: 0, id: 'p1', name: 'Henry Young' }], "Couldn't take Henry Young off — put back"],
    ['onUnassignFace', [{ face_index: 0, id: 'p1', known_as: 'Hank' }], "Couldn't take Hank off — put back"],
    ['onUnassignFace', [{ face_index: 0, id: 'p1' }], "Couldn't take that name off — put back"],
    ['onDismissFace', [{ face_index: 1 }], "Couldn't dismiss that face — put back"],
    ['onDismissFace', [{ face_index: 2 }, true], "Couldn't bring that face back"],
    ['onRejectGuess', [{ face_index: 1 }, 'p2'], "Couldn't record that it isn't Margaret Young — put back"],
    ['onDescribe', [{ path: 'a.jpg' }, 'new'], "Couldn't save the description — put back"],
    ['onRedate', [{ path: 'a.jpg' }, { timestamp: '1999-05-01T12:00:00', precision: 'day' }], "Couldn't change the date — put back"],
    ['onRelocate', [{ path: 'a.jpg' }, { latitude: 3, longitude: 4, place_name: 'Burlington' }], "Couldn't move it to Burlington — put back"],
    ['onRelocate', [{ path: 'a.jpg' }, { latitude: 3, longitude: 4 }], "Couldn't move it to that place — put back"],
    ['onHide', [{ path: 'a.jpg' }, true], "Couldn't hide it — put back"],
    ['onHide', [{ path: 'a.jpg' }, false], "Couldn't unhide it — put back"],
  ])('%s that fails puts it back and says so', async (name, args, message) => {
    const s = setup()
    await act(async () => { s.edits[name](...args); await flush() })
    expect(s.heard).toEqual([message])
    expect(s.shown()).toBe(detail)
  })

  it.each([
    ['onCreatePerson', [{ face_index: 1 }, 'Cousin Ed'], d => d.people.at(-1).name, 'Cousin Ed'],
    ['onUnassignFace', [{ face_index: 0, id: 'p1' }], d => d.people.length, 0],
    ['onDismissFace', [{ face_index: 1 }], d => d.dismissed.length, 2],
    ['onRejectGuess', [{ face_index: 1 }, 'p2'], d => d.unidentified[0].suggestion, null],
    ['onDescribe', [{ path: 'a.jpg' }, 'new'], d => d.description, 'new'],
    ['onRedate', [{ path: 'a.jpg' }, { timestamp: '1999-05-01T12:00:00', precision: 'day' }], d => d.timestamp.value, '1999-05-01T12:00:00'],
    ['onRelocate', [{ path: 'a.jpg' }, { latitude: 3, longitude: 4, place_name: 'Burlington' }], d => d.location.city, 'Burlington'],
    ['onHide', [{ path: 'a.jpg' }, true], d => d.hidden, true],
  ])('%s shows at once', (name, args, pick, expected) => {
    const s = setup({ [name]: vi.fn(() => new Promise(() => {})) })
    act(() => { s.edits[name](...args) })
    expect(pick(s.shown())).toBe(expected)
  })

  it('offers nothing the page did not pass', () => {
    const { result } = renderHook(() => useOptimisticEdits('a.jpg', detail, {}))
    expect(result.current.onAssignFace).toBeUndefined()
  })
})
