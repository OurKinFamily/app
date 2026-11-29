// Prod, 2026-11-29: scrolling Dorothy's overview crashed with
// "t.timestamp.slice is not a function". Seven photos had a timestamp stored
// as a Neo4j DateTime, which reached the app as an object. The grid now
// treats such a date as undated instead of throwing.
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MediaGrid } from '../../../src/ui/MediaGrid.jsx'

function setupGrid(items) {
  return render(<MediaGrid items={items} width={800} selected={new Set()} onSelectionChange={() => {}} />)
}

describe('MediaGrid given a photo whose date is not text', () => {
  it('still renders the photos that do have dates', () => {
    setupGrid([
      { path: 'archive/2001/05/a.jpg', timestamp: '2001-05-04T12:00:00' },
      { path: 'archive/2022/10/b.png', timestamp: { _DateTime__date: { _Date__year: 2022 } } },
    ])
    expect(screen.getByText(/2001/)).toBeInTheDocument()
  })
})
