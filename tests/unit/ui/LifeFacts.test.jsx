import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

const who = { ents: {} }
vi.mock('../../../src/contexts/MeContext', () => ({
  useMe: () => ({ me: { session: { is_owner: false }, entitlements: who.ents }, isAdmin: false }),
}))
const { LifeFacts } = await import('../../../src/ui/LifeFacts')

const SHOEMAKER = {
  id: 'f1', type: 'occupation', value: 'Shoemaker', detail: 'Alfred Kimball Shoe Co.',
  date: '1917-06-05', date_precision: 'day', place: 'Lawrence, Massachusetts',
  source_title: 'WWI draft registration card', source_note: null, confidence: 'confirmed',
}
const HOME = { id: 'f2', type: 'residence', value: '90 Elm St.', date: '1950', date_precision: 'year', confidence: 'probable' }

const ALL = { CAN_ADD_FACTS: 'all', CAN_EDIT_FACTS: 'all', CAN_DELETE_FACTS: 'all' }

/** fetch answering GET with BODY and anything else with an empty success. */
function api(body) {
  const fn = vi.fn((url, init) => Promise.resolve(
    !init || !init.method
      ? { ok: true, status: 200, json: () => Promise.resolve(body) }
      : { ok: true, status: init.method === 'DELETE' ? 204 : 200, json: () => Promise.resolve({}) },
  ))
  vi.stubGlobal('fetch', fn)
  return fn
}

function setup({ facts = [SHOEMAKER, HOME], hidden = false, ents = {}, editable = false } = {}) {
  who.ents = ents
  const fetchFn = api({ facts, hidden })
  const view = render(<LifeFacts personId="p1" editable={editable} />)
  return { fetchFn, ...view }
}

const writes = fetchFn => fetchFn.mock.calls.filter(([, init]) => init?.method)

beforeEach(() => { who.ents = {} })
afterEach(() => vi.unstubAllGlobals())

describe('LifeFacts', () => {
  describe('reading', () => {
    it('groups facts under family labels', async () => {
      setup()
      expect(await screen.findByText('Work')).toBeInTheDocument()
      expect(screen.getByText('Homes')).toBeInTheDocument()
    })

    it('says when, what, and the detail and place', async () => {
      setup()
      expect(await screen.findByText('Shoemaker', { exact: false })).toBeInTheDocument()
      expect(screen.getByText('5 June 1917 ·', { exact: false })).toBeInTheDocument()
      expect(screen.getByText('Alfred Kimball Shoe Co. · Lawrence, Massachusetts')).toBeInTheDocument()
    })

    it('keeps where a fact came from off the page', async () => {
      setup()
      await screen.findByText('Work')
      expect(screen.queryByText(/WWI draft registration card/)).toBeNull()
    })

    it('marks a fact nobody is sure of', async () => {
      setup({ facts: [{ ...HOME, confidence: 'possible' }] })
      expect(await screen.findByText('(maybe)', { exact: false })).toBeInTheDocument()
    })

    it('offers no controls outside Details, whatever the flags', async () => {
      setup({ ents: ALL })
      await screen.findByText('Work')
      expect(screen.queryByRole('button', { name: 'Add a life detail' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Edit Shoemaker' })).toBeNull()
    })
  })

  describe('when there is nothing to show', () => {
    it('renders nothing for a living person the viewer may not see', async () => {
      const { container, fetchFn } = setup({ hidden: true })
      await waitFor(() => expect(fetchFn).toHaveBeenCalled())
      expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing when there are no facts and nothing to add', async () => {
      const { container, fetchFn } = setup({ facts: [], editable: true })
      await waitFor(() => expect(fetchFn).toHaveBeenCalled())
      expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing when the facts cannot be read', async () => {
      vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })))
      const { container } = render(<LifeFacts personId="p1" />)
      await waitFor(() => expect(fetch).toHaveBeenCalled())
      expect(container).toBeEmptyDOMElement()
    })

    it('still offers Add in Details when there are none yet', async () => {
      setup({ facts: [], editable: true, ents: ALL })
      expect(await screen.findByRole('button', { name: 'Add a life detail' })).toBeInTheDocument()
    })
  })

  describe('in Details', () => {
    it('adds a fact and sends only what the api takes', async () => {
      const { fetchFn } = setup({ editable: true, ents: ALL })
      fireEvent.click(await screen.findByRole('button', { name: 'Add a life detail' }))
      fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'religion' } })
      fireEvent.change(screen.getByLabelText('What'), { target: { value: 'Armenian Apostolic' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(writes(fetchFn)).toHaveLength(1))
      const [url, init] = writes(fetchFn)[0]
      expect(url).toBe('/api/people/p1/facts')
      expect(init.method).toBe('POST')
      expect(JSON.parse(init.body)).toEqual({
        type: 'religion', value: 'Armenian Apostolic', detail: null, date: null, date_precision: null,
        end_date: null, end_date_precision: null, place: null, source_path: null, source_note: null,
        confidence: 'probable',
      })
    })

    it('edits a fact in place, keeping its source', async () => {
      const { fetchFn } = setup({ editable: true, ents: ALL })
      fireEvent.click(await screen.findByRole('button', { name: 'Edit Shoemaker' }))
      fireEvent.change(screen.getByLabelText('What'), { target: { value: 'Shoe cutter' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(writes(fetchFn)).toHaveLength(1))
      const [url, init] = writes(fetchFn)[0]
      expect(url).toBe('/api/people/p1/facts/f1')
      expect(init.method).toBe('PATCH')
      expect(JSON.parse(init.body)).toMatchObject({ value: 'Shoe cutter', date: '1917-06-05', date_precision: 'day' })
    })

    it('deletes a fact', async () => {
      const { fetchFn } = setup({ editable: true, ents: ALL })
      fireEvent.click(await screen.findByRole('button', { name: 'Edit Shoemaker' }))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
      await waitFor(() => expect(writes(fetchFn)).toHaveLength(1))
      expect(writes(fetchFn)[0]).toEqual(['/api/people/p1/facts/f1', { method: 'DELETE' }])
    })

    it('offers no Delete without the flag', async () => {
      setup({ editable: true, ents: { CAN_EDIT_FACTS: 'all' } })
      fireEvent.click(await screen.findByRole('button', { name: 'Edit Shoemaker' }))
      expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
    })

    it('offers no Add without the flag', async () => {
      setup({ editable: true, ents: { CAN_EDIT_FACTS: 'all' } })
      await screen.findByText('Work')
      expect(screen.queryByRole('button', { name: 'Add a life detail' })).toBeNull()
    })

    it('closes the form on Cancel without writing', async () => {
      const { fetchFn } = setup({ editable: true, ents: ALL })
      fireEvent.click(await screen.findByRole('button', { name: 'Add a life detail' }))
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByLabelText('What')).toBeNull()
      expect(writes(fetchFn)).toHaveLength(0)
    })

    it('keeps the form open and says why when a save fails', async () => {
      who.ents = ALL
      vi.stubGlobal('fetch', vi.fn((url, init) => Promise.resolve(init?.method
        ? { ok: false, status: 403, json: () => Promise.resolve({ detail: 'Not allowed' }) }
        : { ok: true, status: 200, json: () => Promise.resolve({ facts: [SHOEMAKER], hidden: false }) })))
      render(<LifeFacts personId="p1" editable />)
      fireEvent.click(await screen.findByRole('button', { name: 'Edit Shoemaker' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      expect(await screen.findByText('Not allowed')).toBeInTheDocument()
      expect(screen.getByLabelText('What')).toBeInTheDocument()
    })

    it('says why when a delete fails', async () => {
      who.ents = ALL
      vi.stubGlobal('fetch', vi.fn((url, init) => Promise.resolve(init?.method
        ? { ok: false, status: 409, json: () => Promise.resolve({ detail: 'Changed since' }) }
        : { ok: true, status: 200, json: () => Promise.resolve({ facts: [SHOEMAKER], hidden: false }) })))
      render(<LifeFacts personId="p1" editable />)
      fireEvent.click(await screen.findByRole('button', { name: 'Edit Shoemaker' }))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
      expect(await screen.findByText('Changed since')).toBeInTheDocument()
    })
  })
})
