import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { C } from '../ui/tokens'

/**
 * What the sidebar lists: the main menu or, on a person's page, that person's
 * own pages with their name above. The chevron beside the name swaps back to
 * the main menu without leaving the page, and a row there swaps forward again.
 */

function NavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        // Pill sits proud of the rail on the right, flush left — the shape
        // Google Photos uses to imply the sidebar continues off-screen.
        padding: '0 16px 0 22px',
        height: 44,
        borderRadius: '0 24px 24px 0',
        marginRight: 12,
        color: isActive ? C.activeText : C.text,
        background: isActive ? C.activeBg : 'transparent',
        fontWeight: isActive ? 500 : 400,
        fontSize: 14,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
      })}
    >
      {({ isActive }) => (
        <>
          <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  )
}

/** The person's name: the way out of their pages, or back into them. */
function PersonSwitch({ name, back, onClick }) {
  const Chevron = back ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      aria-label={back ? `${name}: back to the main menu` : `${name}: their pages`}
      // On a phone any click in the drawer closes it. This one only turns the page.
      onClick={e => { e.stopPropagation(); onClick() }}
      onMouseEnter={e => { e.currentTarget.style.background = C.hover }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        flexDirection: back ? 'row' : 'row-reverse',
        width: 'calc(100% - 12px)', minHeight: 44,
        padding: back ? '8px 12px 8px 14px' : '8px 12px 8px 22px',
        border: 0, borderRadius: '0 24px 24px 0', background: 'transparent',
        color: C.text, font: 'inherit', fontSize: 14.5, fontWeight: 500,
        lineHeight: 1.3, textAlign: 'left', cursor: 'pointer',
      }}
    >
      <Chevron size={20} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{name}</span>
    </button>
  )
}

const line = { height: 1, background: C.border, margin: '8px 12px 8px 0' }

/**
 * @param groups  the main menu, already cut down to what this viewer may open
 * @param person  { id, name, sections } on a person's page, else null
 */
export function SideNav({ groups, person }) {
  // Which person the reader has stepped back from. Moving to anyone else, or
  // away and back, starts on that person's pages again.
  const [backFrom, setBackFrom] = useState(null)
  const id = person?.id ?? null
  if (backFrom && backFrom !== id) setBackFrom(null)

  if (person && backFrom !== id) {
    return (
      <>
        <PersonSwitch back name={person.name} onClick={() => setBackFrom(id)} />
        <div style={line} />
        {person.sections.map(s => <NavItem key={s.to} {...s} />)}
      </>
    )
  }

  return (
    <>
      {person && (
        <>
          <PersonSwitch name={person.name} onClick={() => setBackFrom(null)} />
          <div style={line} />
        </>
      )}
      {groups.map((group, gi) => (
        <div key={gi} style={{ marginBottom: 8 }}>
          {group.heading && (
            <>
              <div style={line} />
              <div style={{ padding: '8px 16px 4px 22px', fontSize: 12,
                            color: C.muted, fontWeight: 500 }}>
                {group.heading}
              </div>
            </>
          )}
          {group.items.map(it => <NavItem key={it.to} {...it} />)}
        </div>
      ))}
    </>
  )
}
