import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, render } from '@testing-library/react'
import { Can, NotOpen } from '../../../src/components/Can'

const mockMe = vi.fn()
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => mockMe() }))

function setupCan(state, fallback) {
  mockMe.mockReturnValue(state)
  return render(<Can flag="CAN_VIEW_PHOTOS" fallback={fallback}><div>photos</div></Can>)
}

describe('Can', () => {
  beforeEach(() => { mockMe.mockReset() })

  it('shows nothing while who-am-I is still loading', () => {
    const { container } = setupCan({ loading: true, me: null }, <div>closed</div>)
    expect(container.firstChild).toBeNull()
  })

  it('shows the children to someone holding the flag', () => {
    setupCan({ loading: false, me: { entitlements: { CAN_VIEW_PHOTOS: 'all' } } })
    expect(screen.getByText('photos')).toBeInTheDocument()
  })

  it('shows the fallback to someone without it', () => {
    setupCan({ loading: false, me: { entitlements: {} } }, <div>closed</div>)
    expect(screen.queryByText('photos')).toBeNull()
    expect(screen.getByText('closed')).toBeInTheDocument()
  })

  it('shows nothing at all when no fallback is given', () => {
    const { container } = setupCan({ loading: false, me: { entitlements: {} } })
    expect(container.firstChild).toBeNull()
  })
})

describe('NotOpen', () => {
  it('names what is closed and who to ask', () => {
    render(<NotOpen what="Photos" />)
    expect(screen.getByText("Photos aren't open to you yet")).toBeInTheDocument()
    expect(screen.getByText(/ask whoever invited you/)).toBeInTheDocument()
  })
})

describe('NotOpen, for a single thing', () => {
  it('reads as a sentence', () => {
    render(<NotOpen what="Search" are="isn't" />)
    expect(screen.getByText("Search isn't open to you yet")).toBeInTheDocument()
  })
})
