import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DetailVideo } from '../../../src/ui/DetailVideo'
import { BiographyProse } from '../../../src/ui/BiographyProse'

// Someone who may see photos but not play videos (no CAN_PLAY_VIDEOS).
vi.mock('../../../src/contexts/MeContext', () => ({ useCan: key => key !== 'CAN_PLAY_VIDEOS' }))

describe('without CAN_PLAY_VIDEOS', () => {
  it('the lightbox shows the still and says why, with no player', () => {
    render(<DetailVideo src="/api/media/archive/a.mov" poster="/api/media/thumb/a.mov.poster.jpg" />)
    expect(document.querySelector('video')).toBeNull()
    expect(document.querySelector('img').getAttribute('src')).toBe('/api/media/thumb/a.mov.poster.jpg')
    expect(screen.getByRole('note')).toHaveTextContent("Videos aren't open to you yet")
  })

  it('a biography film shows its poster instead of a player', () => {
    render(<BiographyProse markdown="![Reel three](heritage/young/reel-3.mp4)" />)
    expect(document.querySelector('video')).toBeNull()
    expect(screen.getByAltText('Reel three').getAttribute('src')).toContain('reel-3.mp4.poster.jpg')
  })
})
