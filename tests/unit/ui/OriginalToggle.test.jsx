import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { OriginalToggle } from '../../../src/ui/OriginalToggle'

function setupToggle(props = {}) {
  const onToggle = vi.fn()
  const onUseOriginal = vi.fn()
  render(<OriginalToggle showing={false} onToggle={onToggle} onUseOriginal={onUseOriginal} {...props} />)
  return { onToggle, onUseOriginal }
}

describe('OriginalToggle', () => {
  it('offers to show the original of an edited photo', () => {
    const { onToggle } = setupToggle()
    fireEvent.click(screen.getByLabelText('Show the original'))
    expect(onToggle).toHaveBeenCalled()
    expect(screen.queryByText('Use the original')).toBeNull()
  })

  describe('while the original is showing', () => {
    it('asks before putting it back, then does', () => {
      const { onUseOriginal } = setupToggle({ showing: true })
      fireEvent.click(screen.getByText('Use the original'))
      expect(screen.getByText('Undo every edit to this photo?')).toBeInTheDocument()
      expect(onUseOriginal).not.toHaveBeenCalled()
      fireEvent.click(screen.getByText('Yes'))
      expect(onUseOriginal).toHaveBeenCalled()
    })

    it('lets you change your mind', () => {
      const { onUseOriginal } = setupToggle({ showing: true })
      fireEvent.click(screen.getByText('Use the original'))
      fireEvent.click(screen.getByText('No'))
      expect(onUseOriginal).not.toHaveBeenCalled()
      expect(screen.getByText('Use the original')).toBeInTheDocument()
    })

    it('only offers it to someone allowed to', () => {
      setupToggle({ showing: true, onUseOriginal: undefined })
      expect(screen.queryByText('Use the original')).toBeNull()
    })
  })
})

describe('HiddenBadge', () => {
  it('says the photo is hidden', async () => {
    const { HiddenBadge } = await import('../../../src/ui/OriginalToggle')
    render(<HiddenBadge />)
    expect(screen.getByText('Hidden')).toBeInTheDocument()
  })
})
