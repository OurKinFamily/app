import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { InfoPanel } from '../../../src/ui/MediaInfoPanel'

// Someone who may see photos but not their camera and file details.
vi.mock('../../../src/contexts/MeContext', () => ({
  useIsAdmin: () => false,
  useMe: () => ({ me: null, isAdmin: false }),
  useCan: key => key !== 'CAN_VIEW_PHOTO_INFO',
}))

const ITEM = { path: 'archive/2020/01/IMG_0001.jpg', filename: 'IMG_0001.jpg', timestamp: '2020-01-05T12:00:00Z' }
const DETAIL = {
  filename: 'IMG_0001.jpg', description: 'Lake day',
  camera: { make: 'Apple', model: 'iPhone 11' }, settings: { iso: 50 },
  file: { size: 2048, mimeType: 'image/jpeg' },
  media: { width: 4, height: 3, format: 'jpeg', dominantColor: '#123456' },
}

describe('without CAN_VIEW_PHOTO_INFO', () => {
  it('the info panel leaves out the camera, the file and its name', () => {
    render(<InfoPanel item={ITEM} detail={DETAIL} />)
    expect(screen.queryByText('IMG_0001.jpg')).toBeNull()
    expect(screen.queryByText(/iPhone 11/)).toBeNull()
    expect(screen.queryByText('image/jpeg')).toBeNull()
    expect(document.querySelector('[title^="dominant"]')).toBeNull()
  })
})
