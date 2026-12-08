import { useEffect, useState } from 'react'
import { MapPin, Tag, Users, X } from 'lucide-react'
import { C } from './tokens'
import { placeLabel } from '../lib/placeFilter'
import { getPerson } from '../lib/api'
import { mediaUrl } from '../lib/media'
import { displayName } from '../lib/people'

/**
 * What the gallery is narrowed to — a town or state, and the people chosen —
 * each a chip with the ✕ that takes just that one away. Draws nothing when
 * the gallery isn't narrowed.
 */

function Chip({ lead, label, onClear }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6, height: 32,
      padding: '0 4px 0 6px', borderRadius: 16, fontSize: 13,
      background: C.activeBg, color: C.activeText, maxWidth: 260,
    }}>
      {lead}
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      <button type="button" onClick={onClear} aria-label={`Stop showing only ${label}`} style={{
        display: 'grid', placeItems: 'center', width: 24, height: 24, flex: 'none', border: 0,
        borderRadius: '50%', background: 'transparent', color: C.activeText, cursor: 'pointer',
      }}><X size={14} /></button>
    </span>
  )
}

// The address carries only the id; the name and face are looked up.
function PersonChip({ id, onClear }) {
  const [person, setPerson] = useState(null)
  useEffect(() => {
    let alive = true
    getPerson(id).then(p => { if (alive) setPerson(p) }).catch(() => {})
    return () => { alive = false }
  }, [id])
  const label = person ? displayName(person) : '…'
  const lead = person?.avatar
    ? <img src={mediaUrl(person.avatar)} alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
    : <span style={{ width: 22 }} />
  return <Chip lead={lead} label={label} onClear={onClear} />
}

// A circle's or a named place's name, looked up from its id like a person's.
function NamedChip({ url, icon: Icon, onClear }) {
  const [name, setName] = useState(null)
  useEffect(() => {
    let alive = true
    fetch(url).then(r => (r.ok ? r.json() : null))
      .then(g => { if (alive && g) setName(g.name) }).catch(() => {})
    return () => { alive = false }
  }, [url])
  return <Chip lead={<Icon size={14} style={{ marginLeft: 4 }} />} label={name ?? '…'} onClear={onClear} />
}

export function FilterChips({ filters, onChange }) {
  const place = filters.city || filters.state
  if (!place && !filters.people.length && !filters.spot && !filters.circle && !filters.place) return null
  return (
    <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6 }}>
      {place && (
        <Chip
          lead={<MapPin size={14} style={{ marginLeft: 4 }} />}
          label={placeLabel(filters)}
          onClear={() => onChange({ ...filters, city: '', state: '' })}
        />
      )}
      {filters.spot && (
        <Chip
          lead={<Tag size={14} style={{ marginLeft: 4 }} />}
          label={filters.spot}
          onClear={() => onChange({ ...filters, spot: '' })}
        />
      )}
      {filters.place && (
        <NamedChip url={`/api/places/named/${filters.place}`} icon={MapPin}
          onClear={() => onChange({ ...filters, place: '' })} />
      )}
      {filters.circle && (
        <NamedChip url={`/api/groups/${filters.circle}`} icon={Users}
          onClear={() => onChange({ ...filters, circle: '' })} />
      )}
      {filters.people.map(id => (
        <PersonChip key={id} id={id}
          onClear={() => onChange({ ...filters, people: filters.people.filter(p => p !== id) })} />
      ))}
    </span>
  )
}
