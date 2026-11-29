import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { InfoPanel } from '../../../src/ui/MediaInfoPanel'

const canMap = { value: false }
vi.mock('../../../src/contexts/MeContext', () => ({
  useIsAdmin: () => false,
  useMe: () => ({ me: null, isAdmin: false }),
  useCan: key => key !== 'CAN_VIEW_MAP' || canMap.value,
}))
vi.mock('../../../src/ui/PlaceMap', () => ({ PlaceMap: () => <div>the little map</div> }))

const ITEM = { path: 'archive/2026/11/a.jpg', timestamp: '2026-11-26T16:46:00Z' }
const DETAIL = { location: { latitude: 42.81633, longitude: -71.06402, city: 'Plaistow', state: 'NH' } }

describe('the lightbox map', () => {
  it('is left out without CAN_VIEW_MAP, while the place still reads', () => {
    canMap.value = false
    render(<InfoPanel item={ITEM} detail={DETAIL} />)
    expect(screen.queryByText('the little map')).toBeNull()
    expect(screen.getByText('Plaistow, NH')).toBeInTheDocument()
  })

  it('shows for someone who has it', () => {
    canMap.value = true
    render(<InfoPanel item={ITEM} detail={DETAIL} />)
    expect(screen.getByText('the little map')).toBeInTheDocument()
  })
})
