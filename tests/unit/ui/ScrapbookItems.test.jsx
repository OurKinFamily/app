import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ScrapbookItems } from '../../../src/ui/ScrapbookItems'

function setupItems(items) {
  render(<ScrapbookItems items={items} onOpen={vi.fn()} />)
}

describe('ScrapbookItems', () => {
  it('prints a page’s date under its caption', () => {
    setupItems([{ path: 'a.png', context_subject: 'Amelia at 1 year', content_date: '2023-02-12' }])
    expect(screen.getByText('2023-02-12')).toBeInTheDocument()
  })

  it('leaves a low-confidence date off the tile', () => {
    setupItems([{
      path: 'b.png', context_subject: 'Amelia in her crib',
      content_date: '2023-10-02', content_date_confidence: 'low', place_name: 'Plaistow',
    }])
    expect(screen.queryByText(/2023-10-02/)).not.toBeInTheDocument()
    expect(screen.getByText('Plaistow')).toBeInTheDocument()
  })

  it('marks a taped song with who sings lead', () => {
    setupItems([{ path: 'A7.flac', context_subject: '634-5789', vocals: 'Jimmy' }])
    expect(screen.getByText('🎤 Jimmy')).toBeInTheDocument()
  })

  it('shows no singer chip on a track nobody is credited for', () => {
    setupItems([{ path: 'A6.flac', context_subject: 'Something You Got' }])
    expect(screen.queryByText(/🎤/)).not.toBeInTheDocument()
  })
})
