import { describe, it, expect, afterEach } from 'vitest'
import { lookup, lookupHref, flatRows, mapFocus } from '../../../src/lib/lookup'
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
    ['places', { lat: 30.27, lng: -97.74 }, '/places?lat=30.27&lng=-97.74&z=12'],
    ['places', { lat: null, lng: null }, '/places'],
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

describe('mapFocus', () => {
  it('reads the centre and zoom from the address', () => {
    expect(mapFocus('?lat=30.27&lng=-97.74&z=9')).toEqual({ center: [30.27, -97.74], zoom: 9 })
  })

  it('zooms to a town when no zoom is given', () => {
    expect(mapFocus('?lat=1&lng=2')).toEqual({ center: [1, 2], zoom: 12 })
  })

  it.each(['', '?lat=1', '?lat=x&lng=2'])('gives the usual map for %j', search => {
    expect(mapFocus(search)).toBeNull()
  })
})
