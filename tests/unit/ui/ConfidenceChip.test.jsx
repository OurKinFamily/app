import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ConfidenceChip } from '../../../src/ui/ConfidenceChip'

describe('ConfidenceChip', () => {
  it.each(['medium', 'low'])('flags a %s-confidence date, with where it came from', level => {
    render(<ConfidenceChip confidence={level} source="filename" />)
    expect(screen.getByText(level)).toHaveAttribute('title', `${level} confidence — from filename`)
  })

  it.each(['high', undefined, 'something else'])('says nothing for %s', level => {
    const { container } = render(<ConfidenceChip confidence={level} />)
    expect(container.firstChild).toBeNull()
  })

  it('still reads without a source', () => {
    render(<ConfidenceChip confidence="low" />)
    expect(screen.getByText('low')).toHaveAttribute('title', 'low confidence')
  })
})
