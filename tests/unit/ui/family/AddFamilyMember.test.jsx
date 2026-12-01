import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AddFamilyMember } from '../../../../src/ui/family/AddFamilyMember'

const me = { id: 'me', name: 'Stephen Young' }

function setup({ relatives = {}, fail = false } = {}) {
  const calls = []
  global.fetch = vi.fn(async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null })
    if (fail && url.includes('/relationships')) return { ok: false, json: async () => ({}) }
    if (url.endsWith('/people/')) return { ok: true, json: async () => ({ id: 'new1' }) }
    return { ok: true, json: async () => [] }
  })
  const onSaved = vi.fn()
  render(<AddFamilyMember person={me} relatives={relatives} onClose={() => {}} onSaved={onSaved} />)
  return { calls, onSaved }
}

const click = name => fireEvent.click(screen.getByRole('button', { name }))

describe('AddFamilyMember', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('adds a new spouse whose marriage ended, and says so first', async () => {
    const { calls, onSaved } = setup()
    click('Spouse')
    click('Somebody new')
    fireEvent.change(screen.getByPlaceholderText('Their full name'), { target: { value: 'Jane Smith' } })
    click('Divorced')
    expect(screen.getByText('Stephen Young and Jane Smith were married; it ended')).toBeInTheDocument()

    click('Add them')
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(calls.map(c => c.url)).toEqual(['/api/people/', '/api/people/me/relationships'])
    expect(calls[1].body).toEqual({ rel_type: 'spouse', target_id: 'new1', ended: true, ended_reason: 'divorce' })
  })

  it('asks for a mother and a father when there are no parents yet', () => {
    setup()
    click('Parent')
    expect(screen.getByText('Mother')).toBeInTheDocument()
    expect(screen.getByText('Father')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add them' })).toBeDisabled()
  })

  it('will not add a sibling to somebody with no parents', () => {
    setup()
    click('Sibling')
    expect(screen.getByText(/Add Stephen Young’s parents first/)).toBeInTheDocument()
  })

  it('says how far it got when a save fails part way', async () => {
    const { onSaved } = setup({ fail: true })
    click('Spouse')
    click('Somebody new')
    fireEvent.change(screen.getByPlaceholderText('Their full name'), { target: { value: 'Jane Smith' } })
    click('Add them')
    expect(await screen.findByText(/Saved the first 1 of 2 steps/)).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })
})
