import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BiographyProse } from '../../../src/ui/BiographyProse'

let allowed = true
vi.mock('../../../src/contexts/MeContext', () => ({ useCan: () => allowed }))

const MD = '![His autobiography, read aloud](heritage/jimmy/autobiography_1999/read-aloud.mp3)'

function setupBio(canListen) {
  allowed = canListen
  render(<BiographyProse markdown={MD} />)
}

describe('a recording written into a biography', () => {
  it('plays in a player with its caption beneath', () => {
    setupBio(true)
    expect(document.querySelector('audio').getAttribute('src')).toContain('autobiography_1999/read-aloud.mp3')
    expect(screen.getByText('His autobiography, read aloud')).toBeInTheDocument()
  })

  it('shows only the caption to a reader who may not play recordings', () => {
    setupBio(false)
    expect(document.querySelector('audio')).toBeNull()
    expect(screen.getByText('His autobiography, read aloud')).toBeInTheDocument()
  })
})
