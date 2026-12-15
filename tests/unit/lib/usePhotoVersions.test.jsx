import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { usePhotoVersions } from '../../../src/lib/usePhotoVersions'

const ITEM = { path: 'a.jpg' }
const DETAIL = {
  path: 'a.jpg',
  versions: { showing: 'color', choices: [{ name: 'original', url: '/o' }, { name: 'color', url: '/c' }] },
}
const setup = (item, detail) => renderHook(p => usePhotoVersions(p.item, p.detail), { initialProps: { item, detail } })

describe('usePhotoVersions', () => {
  it('starts on the version shown everywhere', () => {
    const { result } = setup(ITEM, DETAIL)
    expect(result.current.viewing).toBe('color')
    expect(result.current.url).toBeNull()
  })

  it('looks at another, and back', () => {
    const { result } = setup(ITEM, DETAIL)
    act(() => result.current.view('original'))
    expect(result.current.url).toBe('/o')
    act(() => result.current.reset())
    expect(result.current.url).toBeNull()
  })

  it('starts fresh on the next photo', () => {
    const { result, rerender } = setup(ITEM, DETAIL)
    act(() => result.current.view('original'))
    rerender({ item: { path: 'b.jpg' }, detail: { ...DETAIL, path: 'b.jpg' } })
    expect(result.current.viewing).toBe('color')
  })

  it('ignores versions that belong to the photo before', () => {
    expect(setup({ path: 'b.jpg' }, DETAIL).result.current.versions).toBeNull()
  })

  it.each([
    ['a photo without versions', ITEM, { path: 'a.jpg' }],
    ['a photo still loading', ITEM, undefined],
    ['no photo at all', undefined, undefined],
  ])('has none for %s', (_, item, detail) => {
    const { result } = setup(item, detail)
    expect(result.current.versions).toBeNull()
    expect(result.current.url).toBeNull()
  })
})
