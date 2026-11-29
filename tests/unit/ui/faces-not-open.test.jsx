import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { InfoPanel } from '../../../src/ui/MediaInfoPanel'

const canFaces = { value: false }
vi.mock('../../../src/contexts/MeContext', () => ({
  useIsAdmin: () => false,
  useMe: () => ({ me: null, isAdmin: false }),
  useCan: key => key !== 'CAN_VIEW_FACES' || canFaces.value,
}))
vi.mock('../../../src/ui/PeopleSection', () => ({ PeopleSection: () => <div>who is here</div> }))

const ITEM = { path: 'archive/2026/11/a.jpg', timestamp: '2026-11-26T16:46:00Z' }

describe('who is in the photo', () => {
  it('is left out whole without CAN_VIEW_FACES — not shown as "nobody tagged"', () => {
    canFaces.value = false
    render(<InfoPanel item={ITEM} detail={{}} />)
    expect(screen.queryByText('who is here')).toBeNull()
  })

  it('shows for someone who has it', () => {
    canFaces.value = true
    render(<InfoPanel item={ITEM} detail={{}} />)
    expect(screen.getByText('who is here')).toBeInTheDocument()
  })
})
