import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { Images, Users } from 'lucide-react'
import { SideNav } from '../../../src/layouts/SideNav'

const groups = [{ heading: 'People & places', items: [{ to: '/people', label: 'People', icon: Users }] }]
const person = (id, name) => ({ id, name, sections: [{ to: `/people/${id}/overview`, label: 'Gallery', icon: Images }] })
const amelia = person('a', 'Amelia Young')

function setupNav(who) {
  const onDrawerClick = vi.fn()
  const ui = p => <MemoryRouter><nav onClick={onDrawerClick}><SideNav groups={groups} person={p} /></nav></MemoryRouter>
  const view = render(ui(who))
  return { onDrawerClick, show: p => view.rerender(ui(p)) }
}
const links = () => screen.getAllByRole('link').map(a => a.textContent)
const back = () => fireEvent.click(screen.getByRole('button', { name: /back to the main menu/ }))

describe('SideNav', () => {
  it('lists the main menu away from a person', () => {
    setupNav(null)
    expect(links()).toEqual(['People'])
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  describe('on a person\'s page', () => {
    it('lists their pages under their name', () => {
      setupNav(amelia)
      expect(screen.getByText('Amelia Young')).toBeInTheDocument()
      expect(links()).toEqual(['Gallery'])
    })

    it('goes back to the main menu, and forward again', () => {
      setupNav(amelia)
      back()
      expect(links()).toEqual(['People'])
      fireEvent.click(screen.getByRole('button', { name: 'Amelia Young: their pages' }))
      expect(links()).toEqual(['Gallery'])
    })

    it('keeps a phone\'s drawer open while turning the page', () => {
      const s = setupNav(amelia)
      back()
      expect(s.onDrawerClick).not.toHaveBeenCalled()
    })

    it('starts on the next person\'s pages after stepping back from one', () => {
      const s = setupNav(amelia)
      back()
      s.show(person('h', 'Henry Young'))
      expect(links()).toEqual(['Gallery'])
      s.show(amelia)
      expect(links()).toEqual(['Gallery'])
    })
  })
})
