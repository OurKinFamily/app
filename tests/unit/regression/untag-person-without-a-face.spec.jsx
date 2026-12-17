import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { PeopleSection } from '../../../src/ui/PeopleSection'

// Bug (2026-12-17): somebody tagged on a photo with no face had a button to
// take them off that did nothing, because it only went through their faces.

function setupSection(people) {
  const onUnassignFace = vi.fn()
  render(
    <MemoryRouter>
      <PeopleSection detail={{ people }} may={{ untag: () => true }} onUnassignFace={onUnassignFace} />
    </MemoryRouter>,
  )
  return onUnassignFace
}

describe('taking somebody off a photo', () => {
  it('works when they were tagged without a face', () => {
    const off = setupSection([{ id: 'd', name: 'Dorothy', face_index: null }])
    fireEvent.click(screen.getByTitle('Take Dorothy off this photo'))
    expect(off.mock.calls.map(([p]) => [p.id, p.face_index])).toEqual([['d', null]])
  })

  it('takes off both tags when they have one on a face as well', () => {
    const off = setupSection([
      { id: 'd', name: 'Dorothy', face_index: null }, { id: 'd', name: 'Dorothy', face_index: 1 },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Not Dorothy' }))
    expect(off.mock.calls.map(([p]) => p.face_index)).toEqual([1, null])
  })
})
