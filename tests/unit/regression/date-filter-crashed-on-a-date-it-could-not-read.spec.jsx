import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DateFilter } from '../../../src/ui/DateFilter'
import { NO_FILTERS } from '../../../src/ui/galleryFilters'

// Choosing Before or After took the whole page down with "RangeError: Invalid
// time value": stepping a date a day back or forward called toISOString on a
// date Date could not hold — a six-digit year from the date box mid-typing, or
// an end that wasn't a date at all.

function setupDateFilter(filters = {}) {
  const onChange = vi.fn()
  render(<DateFilter filters={{ ...NO_FILTERS, ...filters }} onChange={onChange} />)
  return { onChange }
}

describe('the date filter, given a date it cannot read', () => {
  it('stays up while a six-digit year is typed, and will not apply it', () => {
    setupDateFilter()
    fireEvent.click(screen.getByRole('button', { name: 'Filter by date' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Before' }))
    fireEvent.change(screen.getByLabelText('Before'), { target: { value: '202612-03-01' } })
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })

  it('opens on an After whose end is not a date', () => {
    setupDateFilter({ dateFrom: 'not-a-date' })
    fireEvent.click(screen.getByRole('button', { name: /Date:/ }))
    expect(screen.getByRole('tab', { name: 'After' })).toHaveAttribute('aria-selected', 'true')
  })

  it('still applies a real Before as the day before', () => {
    const { onChange } = setupDateFilter()
    fireEvent.click(screen.getByRole('button', { name: 'Filter by date' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Before' }))
    fireEvent.change(screen.getByLabelText('Before'), { target: { value: '2000-03-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ dateFrom: '', dateTo: '2000-02-29' }))
  })
})
