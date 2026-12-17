import { renderHook, act } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useNavOpen } from '../../../src/layouts/useNavOpen'

function setupNavOpen(path, width = 1280) {
  vi.stubGlobal('innerWidth', width)
  const h = renderHook(p => useNavOpen(p), { initialProps: path })
  return { open: () => h.result.current[0], set: v => act(() => h.result.current[1](v)), go: h.rerender }
}

describe('useNavOpen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('folds away for the gallery and comes out for a person', () => {
    const nav = setupNavOpen('/')
    expect(nav.open()).toBe(false)
    nav.go('/people/a/overview')
    expect(nav.open()).toBe(true)
  })

  it('stays closed on a person\'s page on a phone', () => {
    expect(setupNavOpen('/people/a/overview', 390).open()).toBe(false)
  })

  it('stays as it was left between one person\'s pages', () => {
    const nav = setupNavOpen('/people/a/overview')
    nav.set(false)
    nav.go('/people/a/timeline')
    expect(nav.open()).toBe(false)
  })
})
