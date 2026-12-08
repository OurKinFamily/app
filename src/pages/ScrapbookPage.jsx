import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight, Search } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { CollectionCard } from '../ui/CollectionCard'
import { LoadingDots } from '../ui/LoadingDots'
import { collectionCount } from '../lib/useScrapbook'
import { mediaUrl, mediumUrl } from '../lib/media'
import { C } from '../ui/tokens'
import { FamilyFilter } from '../ui/FamilyFilter'
import { DEFAULT_FAMILY } from '../lib/familyFilters'

/**
 * Every scrapbook, one shelf per person (Stephen, 2026-11-29).
 *
 * Journals, letters, school papers, yearbooks — scanned rather than
 * photographed, and each belonging to somebody. Some people have dozens, so a
 * flat grid would be one person's journals and then everybody else; a shelf
 * each keeps them side by side. A shelf shows a few covers and links to the
 * rest on that person's Scrapbook tab.
 *
 * The api leaves out what the viewer may not see (owners outside their scope,
 * private ones), so this page shows whatever comes back.
 */

// The kinds a person would say out loud, each covering the stored types.
const KINDS = [
  ['journals', 'Journals & letters', ['journal', 'letters', 'address_book']],
  ['school', 'School', ['school_papers', 'school_record', 'high_school', 'class_videos']],
  ['yearbooks', 'Yearbooks & photographs', ['yearbook', 'senior_photos', 'photo_album', 'photographs']],
  ['movies', 'Home movies', ['home_movies', 'context_footage']],
  ['interviews', 'Interviews & recordings', ['interview']],
  ['baby', 'Baby books', ['baby_book']],
  ['records', 'Records & papers', ['records', 'documents', 'medical_records', 'military', 'newspaper',
    'clippings', 'clipping', 'obituary', 'context']],
  ['hobbies', 'Hobbies & art', ['astro', 'electronics_diy', 'art']],
]
const PREVIEW = 6

// The chips you last picked come back next visit — this browser only
// (Stephen: local storage, not the api). A private window may refuse; then
// it simply doesn't remember.
const KEEP = 'v2-scrapbooks-filters'
function remembered() {
  try { return JSON.parse(localStorage.getItem(KEEP)) || {} } catch { return {} }
}

export function ScrapbookPage() {
  const [books, setBooks] = useState(null)
  const [kind, setKind] = useState(() => remembered().kind ?? null)
  const [query, setQuery] = useState('')
  const [family, setFamily] = useState(() => remembered().family ?? DEFAULT_FAMILY)

  useEffect(() => {
    try { localStorage.setItem(KEEP, JSON.stringify({ kind, family })) } catch { /* not important */ }
  }, [kind, family])

  useEffect(() => {
    let alive = true
    fetch(`/api/collections?family=${family}`)
      .then(r => (r.ok ? r.json() : []))
      .then(d => { if (alive) setBooks(d) })
      .catch(() => { if (alive) setBooks([]) })
    return () => { alive = false }
  }, [family])

  const shelves = useMemo(() => {
    if (!books) return []
    const types = kind && KINDS.find(k => k[0] === kind)[2]
    const q = query.trim().toLowerCase()
    const byPerson = new Map()
    for (const b of books) {
      if (types && !types.includes(b.type)) continue
      if (q && ![b.name, b.description, b.person_name, b.person_known_as]
        .filter(Boolean).join(' ').toLowerCase().includes(q)) continue
      if (!byPerson.has(b.person_id)) byPerson.set(b.person_id, { person: b, books: [] })
      byPerson.get(b.person_id).books.push(b)
    }
    // Fullest shelves first; ties alphabetical so the order stays put.
    return [...byPerson.values()].sort((a, b) =>
      b.books.length - a.books.length || a.person.person_name.localeCompare(b.person.person_name))
  }, [books, kind, query])

  if (books === null) return <LoadingDots />

  const present = new Set(books.map(b => b.type))
  const kinds = KINDS.filter(k => k[2].some(t => present.has(t)))
  const pages = books.reduce((n, b) => n + (b.descendant_item_count ?? b.item_count ?? 0), 0)

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 400, margin: '4px 0 4px' }}>Scrapbooks</h1>
      <p style={{ fontSize: 13, color: C.muted, margin: '0 0 16px' }}>
        Journals, letters, school papers and everything else that was scanned rather than
        photographed — {books.length.toLocaleString()} scrapbooks, {pages.toLocaleString()} pages,
        shelved by whose they are.
      </p>

      <div style={{ marginBottom: 10 }}><FamilyFilter value={family} onChange={setFamily} /></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 18 }}>
        <div style={{ position: 'relative', width: 240 }}>
          <Search size={14} style={{
            position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
            color: C.muted, pointerEvents: 'none',
          }} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a scrapbook…"
                 aria-label="Find a scrapbook"
                 style={{
                   width: '100%', boxSizing: 'border-box', height: 30, padding: '0 10px 0 32px',
                   border: `1px solid ${C.border}`, borderRadius: 15,
                   font: 'inherit', fontSize: 12.5, color: C.text, background: C.bg,
                 }} />
        </div>
        <div role="group" aria-label="Kind" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[[null, 'All'], ...kinds].map(([key, label]) => {
            const on = kind === key
            return (
              <button key={key ?? 'all'} type="button" aria-pressed={on} onClick={() => setKind(key)}
                      style={{
                        height: 30, padding: '0 13px', borderRadius: 15, cursor: 'pointer',
                        font: 'inherit', fontSize: 12.5, fontWeight: 500,
                        border: `1px solid ${on ? C.activeText : C.border}`,
                        background: on ? C.activeBg : C.bg, color: on ? C.activeText : C.text,
                      }}>
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {shelves.length === 0 && (
        <p style={{ fontSize: 13.5, color: C.muted, padding: '24px 0' }}>
          {books.length === 0 ? 'No scrapbooks here yet.' : 'Nothing matches.'}
        </p>
      )}

      {shelves.map(({ person, books: theirs }) => (
        <Shelf key={person.person_id} person={person} books={theirs} />
      ))}
    </div>
  )
}

function Shelf({ person, books }) {
  const navigate = useNavigate()
  const tab = `/people/${person.person_id}/scrapbook`
  const name = person.person_name
  const more = books.length - PREVIEW

  return (
    <section style={{ marginBottom: 26 }} aria-label={`${name}'s scrapbooks`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Link to={tab} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: C.text }}>
          <Avatar name={name} src={person.person_avatar ? mediaUrl(person.person_avatar) : null} size={30} />
          <span style={{ fontSize: 15, fontWeight: 500 }}>{name}</span>
        </Link>
        <span style={{ fontSize: 12.5, color: C.muted }}>
          {books.length} {books.length === 1 ? 'scrapbook' : 'scrapbooks'}
        </span>
        <div style={{ flex: 1 }} />
        <Link to={tab} style={{
          display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 12.5,
          color: C.activeText, textDecoration: 'none',
        }}>
          {more > 0 ? `See all ${books.length}` : 'Open their scrapbook'} <ChevronRight size={14} />
        </Link>
      </div>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
        {books.slice(0, PREVIEW).map(b => (
          <CollectionCard
            key={b.id}
            title={b.name}
            subtitle={collectionCount(b)}
            cover={b.cover_path ? mediumUrl(b.cover_path) : null}
            coverAlt=""
            icon={BookOpen}
            stacked={(b.child_count || 0) > 0}
            onClick={() => navigate(`${tab}/${b.id}`)}
          />
        ))}
      </div>
    </section>
  )
}
