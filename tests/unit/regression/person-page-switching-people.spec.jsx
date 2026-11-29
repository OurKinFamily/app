import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useEffect, useState } from 'react'
import { MemoryRouter, Routes, Route, Link, useOutletContext } from 'react-router-dom'

// Bug (2026-11-29): from someone's page, clicking the header avatar (your own
// page) kept the same component, so half the page was still the person you
// had been looking at. Each person now gets a fresh page.

const PEOPLE = { a: { id: 'a', name: 'Amelia Rose Young' }, b: { id: 'b', name: 'Henry F Young' } }

vi.mock('../../../src/lib/api', () => ({
  getPerson: id => Promise.resolve(PEOPLE[id]),
  getRelatives: () => Promise.resolve({ parents: [], children: [], spouses: [], siblings: [] }),
  getPhotos: () => Promise.resolve({ total: 0, paths: [] }),
}))
vi.mock('../../../src/contexts/MeContext', () => ({ useMe: () => ({ me: { person: { id: 'b' } } }) }))
vi.mock('../../../src/lib/usePersonPermissions', () => ({ usePersonPermissions: () => ({}) }))
vi.mock('../../../src/ui/PersonHero', () => ({ PersonHero: ({ person }) => <h1>{person.name}</h1> }))

const { PersonPage } = await import('../../../src/pages/PersonPage')

// A tab that reads its person once, when it first appears — as several real
// tabs do. Kept alive across people, it went on showing the old one.
function OnceTab() {
  const { person } = useOutletContext()
  const [seen, setSeen] = useState(null)
  useEffect(() => { setSeen(person?.name) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <p>Tab about {seen}</p>
}

function setup() {
  return render(
    <MemoryRouter initialEntries={['/people/a/tab']}>
      <Link to="/people/b/tab">Your page</Link>
      <Routes>
        <Route path="/people/:id" element={<PersonPage />}>
          <Route path="tab" element={<OnceTab />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('going from one person straight to another', () => {
  it('shows only the new person', async () => {
    setup()
    expect(await screen.findByText('Tab about Amelia Rose Young')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Your page'))
    expect(await screen.findByRole('heading', { name: 'Henry F Young' })).toBeInTheDocument()
    expect(await screen.findByText('Tab about Henry F Young')).toBeInTheDocument()
    expect(screen.queryByText(/Amelia Rose Young/)).not.toBeInTheDocument()
  })
})
