import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Stephen, 2026-11-29: someone who can't choose a stage's photo shouldn't see
// the lock badge or the cycle button on "Reeling in the years".

let may = {}
vi.mock('../../../src/lib/usePersonPermissions', () => ({ usePersonPermissions: () => may }))
const { LifeStages } = await import('../../../src/ui/LifeStages')

const STAGES = [
  { bucket: 'baby', age_text: 'Baby', thumb_url: '/t1.jpg', path: 'a', count: 3, locked: true },
  { bucket: 'kid', age_text: 'Kid', thumb_url: '/t2.jpg', path: 'b', count: 2, locked: false },
]

function setup(perms) {
  may = perms
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ buckets: STAGES }) }))
  return render(<LifeStages personId="p1" />)
}

describe('reeling in the years', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows a viewer the photos, with no lock and no cycling', async () => {
    setup({ lifeStages: false })
    const img = await screen.findByAltText('Baby')
    fireEvent.mouseEnter(img.closest('figure'))
    expect(screen.queryByTitle('Locked to this photograph')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Show the next/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Unlock|Lock this/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Cycle through/)).not.toBeInTheDocument()
    // …and no empty darkening laid over the photo on hover: only the photo
    // and the button that opens it larger, which everybody gets.
    expect(img.parentElement.children).toHaveLength(2)
    expect(screen.getByLabelText('View Baby larger')).toBeInTheDocument()
  })

  it('gives someone who may choose both controls, on hover only', async () => {
    setup({ lifeStages: true })
    await screen.findByAltText('Baby')
    // Stephen, 2026-11-30: no lock badge at rest — the lock shows on hover.
    expect(screen.queryByLabelText('Unlock this stage')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Locked to this photograph')).not.toBeInTheDocument()
    expect(screen.getByText(/Cycle through/)).toBeInTheDocument()
    fireEvent.mouseEnter(screen.getByAltText('Baby').closest('figure'))
    expect(screen.getByLabelText(/Show the next/)).toBeInTheDocument()
    expect(screen.getByLabelText('Unlock this stage')).toBeInTheDocument()
  })
})
