import { describe, it, expect, afterEach } from 'vitest'
import { lookup, lookupHref, flatRows } from '../../../src/lib/lookup'
import { mockFetch } from '../helpers'

describe('lookup', () => {
  afterEach(() => { delete global.fetch })

  it('asks the api for the words, escaped, and how many of each', async () => {
    const fetch = mockFetch({ q: 'a&b', groups: [] })
    await lookup('a&b', { per: 20 })
    expect(fetch.mock.calls[0][0]).toBe('/api/lookup?q=a%26b&per=20')
  })

  it('asks for four of each unless told otherwise', async () => {
    const fetch = mockFetch({ q: 'aust', groups: [] })
    expect(await lookup('aust')).toEqual({ q: 'aust', groups: [] })
    expect(fetch.mock.calls[0][0]).toContain('per=4')
  })

  it('throws when the api says no', async () => {
    mockFetch({}, { ok: false, status: 403 })
    await expect(lookup('aust')).rejects.toThrow('Search failed')
  })
})

describe('lookupHref', () => {
  it.each([
    ['people', { id: 'p1' }, '/people/p1'],
    ['albums', { id: 'a1' }, '/albums/a1'],
    ['scrapbooks', { id: 'c1', owner: 'p2' }, '/people/p2/scrapbook/c1'],
    ['groups', { id: 'g1' }, '/circles/g1'],
    ['places', { city: 'Austin', state: 'TX' }, '/?city=Austin&state=TX'],
    ['places', { city: null, state: 'TX' }, '/?state=TX'],
    ['something new', { id: 'x' }, null],
  ])('sends %s to the right page', (kind, item, href) => {
    expect(lookupHref(kind, item)).toBe(href)
  })
})

describe('flatRows', () => {
  it('numbers rows straight down through every group', () => {
    const groups = [
      { key: 'people', items: [{ title: 'A' }, { title: 'B' }] },
      { key: 'places', items: [] },
      { key: 'albums', items: [{ title: 'C' }] },
    ]
    expect(flatRows(groups).map(([k, i]) => `${k}:${i.title}`))
      .toEqual(['people:A', 'people:B', 'albums:C'])
  })
})
