import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MeProvider } from '../../../src/contexts/MeContext'
import { MediaDetail } from '../../../src/ui/MediaDetail'
import { _reset } from '../../../src/lib/pendingEdits'

/**
 * The real lightbox, end to end, against a fake api: name a face, see the
 * name at once, and see the age once the save and the refetch are done
 * (app#143 — reported 2026-11-30 as "never added age without refreshing").
 */
const item = { path: 'v.mov', url: '/v.mov', timestamp: '2026-11-26T15:57:34' }
const margaret = { id: 'p2', name: 'Margaret Young', birth_date: '2016-03-01' }
const json = body => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) })

function setup({ onDescribe } = {}) {
  let tagged = false
  let answerTag
  global.fetch = vi.fn((url, init = {}) => {
    if (url.startsWith('/api/admin/me')) return json({ is_admin: true, email: 'x' })
    if (url.startsWith('/api/auth/me')) return Promise.resolve({ ok: false, status: 401 })
    if (url.startsWith('/api/people/search')) return json([{ id: 'p2', name: 'Margaret Young' }])
    if (url.startsWith('/api/gallery/detail')) {
      return json({
        path: 'v.mov',
        description: 'At the lake',
        timestamp: { value: '2026-11-26T15:57:34' },
        people: tagged ? [{ face_index: 0, bbox: [0, 0, 1, 1], ...margaret }] : [],
        unidentified: tagged ? [] : [{
          face_index: 0, bbox: [0, 0, 1, 1], crop_url: '/c0',
          suggestion: { person_id: 'p2', name: 'Margaret Young', score: 0.8 },
        }],
      })
    }
    if (url.startsWith('/api/face-tags/tag') && init.method === 'POST') {
      return new Promise(res => { answerTag = () => { tagged = true; res({ ok: true, status: 200, json: () => ({}) }) } })
    }
    return json({})
  })
  const onAssignFace = async () => {
    const res = await fetch('/api/face-tags/tag', { method: 'POST', body: '{}' })
    if (!res.ok) throw new Error(res.status)
  }
  render(
    <MemoryRouter><MeProvider>
      <MediaDetail item={item} onClose={() => {}} onAssignFace={onAssignFace} onDescribe={onDescribe} />
    </MeProvider></MemoryRouter>,
  )
  return { answer: () => act(async () => { answerTag() }) }
}

async function nameTheFace() {
  fireEvent.click(await screen.findByRole('button', { name: 'Name this face' }))
  fireEvent.change(screen.getByLabelText('Search people'), { target: { value: 'Marg' } })
  fireEvent.click(await screen.findByRole('button', { name: 'Margaret Young' }, { timeout: 2000 }))
}

beforeEach(() => _reset())

describe('MediaDetail — edits shown before they are saved', () => {
  it('shows a new name before the save answers', async () => {
    setup()
    await nameTheFace()
    expect(await screen.findByText('Margaret Young')).toBeInTheDocument()
  })

  it('fills in the age once the save and refetch land', async () => {
    const s = setup()
    await nameTheFace()
    await screen.findByText('Margaret Young')
    expect(screen.queryByText('Age 10')).not.toBeInTheDocument()
    await s.answer()
    expect(await screen.findByText('Age 10')).toBeInTheDocument()
  })

  it('fills in the age after saying yes to a guess', async () => {
    const s = setup()
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, this is Margaret Young' }))
    expect(await screen.findByText('Margaret Young')).toBeInTheDocument()
    await s.answer()
    expect(await screen.findByText('Age 10')).toBeInTheDocument()
  })

  describe('the caption', () => {
    async function writeCaption(text) {
      const box = await screen.findByDisplayValue('At the lake')
      fireEvent.change(box, { target: { value: text } })
      fireEvent.blur(box)
      return box
    }

    it('shows the new caption before the save answers', async () => {
      setup({ onDescribe: () => new Promise(() => {}) })
      const box = await writeCaption('Henry at the lake')
      expect(box).toHaveValue('Henry at the lake')
    })

    it('goes back to the old one when the save fails', async () => {
      let fail
      setup({ onDescribe: () => new Promise((_, rej) => { fail = rej }) })
      const box = await writeCaption('Henry at the lake')
      await act(async () => { fail(new Error('500')) })
      expect(box).toHaveValue('At the lake')
    })
  })
})
