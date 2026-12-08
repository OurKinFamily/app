import { MapPin, X } from 'lucide-react'
import { C } from './tokens'
import { placeLabel } from '../lib/placeFilter'

/** The town or state the gallery is narrowed to, with the ✕ that widens it
 *  again. Draws nothing when there isn't one. */
export function PlaceChip({ filters, onClear }) {
  if (!filters.city && !filters.state) return null
  const label = placeLabel(filters)
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6, height: 32,
      padding: '0 4px 0 12px', borderRadius: 16, fontSize: 13,
      background: C.activeBg, color: C.activeText,
    }}>
      <MapPin size={14} /> {label}
      <button type="button" onClick={onClear} aria-label={`Stop showing only ${label}`} style={{
        display: 'grid', placeItems: 'center', width: 24, height: 24, border: 0,
        borderRadius: '50%', background: 'transparent', color: C.activeText, cursor: 'pointer',
      }}><X size={14} /></button>
    </span>
  )
}
