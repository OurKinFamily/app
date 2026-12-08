import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AdvancedSearchDialog } from '../../../src/ui/AdvancedSearchDialog'

function setupDialog(props = {}) {
  const onClose = vi.fn()
  render(<AdvancedSearchDialog query="aust" onClose={onClose} {...props} />)
  return { onClose }
}

describe('AdvancedSearchDialog', () => {
  it('carries the words over from the search field', () => {
    setupDialog()
    expect(screen.getByPlaceholderText('e.g. “Ellis Island”')).toHaveValue('aust')
  })

  it('is a placeholder: every field and Search are switched off', () => {
    setupDialog()
    screen.getAllByRole('textbox').forEach(f => expect(f).toBeDisabled())
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
  })

  it('closes on Cancel', () => {
    const { onClose } = setupDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
  })
})
