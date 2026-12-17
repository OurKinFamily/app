import { act, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { TimelineGrid } from '../../../src/ui/TimelineGrid'

vi.mock('../../../src/ui/MediaGrid', () => ({ MediaGrid: () => null }))
vi.mock('../../../src/ui/DateScrubber', () => ({ DateScrubber: () => null }))

const buckets = Array.from({ length: 8 }, (_, i) => ({ bucket: `2020-0${8 - i}`, count: 1 }))
let measure

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    constructor(cb) { measure = width => cb([{ contentRect: { width } }]) }
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ media: [{ path: 'a.jpg' }] }) })))
})
afterEach(() => vi.unstubAllGlobals())

test('a tab that has not been shown yet loads one month, not the archive', async () => {
  render(<TimelineGrid buckets={buckets} />)
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
  await act(() => new Promise(r => setTimeout(r, 100)))
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('it carries on filling a short page once the tab is shown', async () => {
  render(<TimelineGrid buckets={buckets} />)
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
  await act(() => new Promise(r => setTimeout(r, 50)))
  act(() => measure(1000))
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(buckets.length))
})
