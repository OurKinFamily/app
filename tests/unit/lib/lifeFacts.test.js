import { describe, it, expect, vi, afterEach } from 'vitest'
import { GROUPS, labelFor, factDate, factWhen, groupFacts, getFacts, addFact, editFact, deleteFact } from '../../../src/lib/lifeFacts'

const respond = (status, body) => vi.fn().mockResolvedValue({
  ok: status < 400, status, json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
})

afterEach(() => vi.unstubAllGlobals())

describe('labels', () => {
  it('says each kind the way family would', () => {
    expect(labelFor('occupation')).toBe('Work')
    expect(labelFor('cause_of_death')).toBe('How they passed')
  })
  it('falls back to Other for a kind it does not know', () => {
    expect(labelFor('horoscope')).toBe('Other')
  })
  it('lists work first', () => {
    expect(GROUPS[0]).toEqual(['occupation', 'Work'])
  })
})

describe('factDate', () => {
  it('is empty without a date', () => expect(factDate(null, 'year')).toBeNull())
  it('says a day', () => expect(factDate('1917-06-05', 'day')).toBe('5 June 1917'))
  it('says a month', () => expect(factDate('1917-06', 'month')).toBe('June 1917'))
  it('says only the year when that is all we know', () => expect(factDate('1917-06-05', 'year')).toBe('1917'))
  it('says a decade', () => expect(factDate('1917', 'decade')).toBe('1910s'))
  it('reads a bare year as a year whatever the precision', () => expect(factDate('1917', 'day')).toBe('1917'))
  it('reads a year-month as a month whatever the precision', () => expect(factDate('1917-06', 'day')).toBe('June 1917'))
})

describe('factWhen', () => {
  it('gives a range', () => expect(factWhen({ date: '1910', date_precision: 'year', end_date: '1920', end_date_precision: 'year' })).toBe('1910 – 1920'))
  it('gives an end alone', () => expect(factWhen({ end_date: '1920', end_date_precision: 'year' })).toBe('until 1920'))
  it('gives a start alone', () => expect(factWhen({ date: '1939', date_precision: 'year' })).toBe('1939'))
  it('gives nothing when undated', () => expect(factWhen({})).toBeNull())
})

describe('groupFacts', () => {
  it('groups in page order and drops empty kinds', () => {
    const out = groupFacts([{ type: 'residence', value: 'a' }, { type: 'occupation', value: 'b' }, { type: 'occupation', value: 'c' }])
    expect(out.map(([t, l, list]) => [t, l, list.length])).toEqual([['occupation', 'Work', 2], ['residence', 'Homes', 1]])
  })
})

describe('calls', () => {
  it('reads a person’s facts', async () => {
    vi.stubGlobal('fetch', respond(200, { facts: [], hidden: false }))
    expect(await getFacts('p1')).toEqual({ facts: [], hidden: false })
    expect(fetch).toHaveBeenCalledWith('/api/people/p1/facts', undefined)
  })
  it('adds one', async () => {
    vi.stubGlobal('fetch', respond(201, { id: 'f1' }))
    await addFact('p1', { type: 'occupation', value: 'x' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/people/p1/facts')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body).value).toBe('x')
  })
  it('edits one', async () => {
    vi.stubGlobal('fetch', respond(200, { id: 'f1' }))
    await editFact('p1', 'f1', { type: 'occupation', value: 'y' })
    expect(fetch.mock.calls[0][0]).toBe('/api/people/p1/facts/f1')
    expect(fetch.mock.calls[0][1].method).toBe('PATCH')
  })
  it('deletes one, which answers with nothing', async () => {
    vi.stubGlobal('fetch', respond(204))
    expect(await deleteFact('p1', 'f1')).toBeNull()
  })
  it('passes on what the api said went wrong', async () => {
    vi.stubGlobal('fetch', respond(403, { detail: 'Not allowed' }))
    await expect(getFacts('p1')).rejects.toThrow('Not allowed')
  })
  it('says something plain when the api gave no reason', async () => {
    vi.stubGlobal('fetch', respond(500))
    await expect(getFacts('p1')).rejects.toThrow('That didn’t work. Try again.')
  })
  it('says something plain when the reason is not text', async () => {
    vi.stubGlobal('fetch', respond(422, { detail: [{ msg: 'bad' }] }))
    await expect(getFacts('p1')).rejects.toThrow('That didn’t work. Try again.')
  })
})
