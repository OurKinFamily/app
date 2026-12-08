import { Modal } from './Modal'
import { C } from './tokens'

/**
 * Advanced search — a placeholder with the shape of the real thing.
 *
 * Every control is drawn and disabled. The point for now is to see how big the
 * dialog wants to be and which questions belong in it; none of them is wired.
 */

const FIELDS = [
  ['Words', 'Anything written: titles, descriptions, transcribed letters and records', 'e.g. “Ellis Island”'],
  ['People', 'Photographs with all of these people in them', 'Add a person'],
  ['Places', 'Taken in, or about, a town or landmark', 'Add a place'],
  ['From', 'Earliest date', 'Any time'],
  ['To', 'Latest date', 'Any time'],
  ['In', 'Only inside one album or scrapbook', 'Anywhere'],
]

const KINDS = ['Photos', 'Videos', 'Documents', 'Audio', 'Scrapbook pages']

const label = { fontSize: 13, fontWeight: 500, color: C.text }
const hint = { fontSize: 12, color: C.muted, marginTop: 2 }
const field = {
  width: '100%', height: 40, marginTop: 8, padding: '0 14px', boxSizing: 'border-box',
  border: `1px solid ${C.border}`, borderRadius: 8, background: C.surface,
  fontSize: 14, color: C.muted, cursor: 'not-allowed',
}

export function AdvancedSearchDialog({ query = '', onClose }) {
  const footer = (
    <>
      <button type="button" onClick={onClose} style={{
        height: 36, padding: '0 18px', border: 0, borderRadius: 18,
        background: 'transparent', color: C.activeText, fontSize: 14,
        fontWeight: 500, cursor: 'pointer',
      }}>Cancel</button>
      <button type="button" disabled style={{
        height: 36, padding: '0 22px', border: 0, borderRadius: 18,
        background: C.hover, color: C.muted, fontSize: 14, fontWeight: 500,
        cursor: 'not-allowed',
      }}>Search</button>
    </>
  )

  return (
    <Modal title="Advanced search" onClose={onClose} footer={footer} width={860}>
      <p style={{
        margin: '0 0 18px', padding: '10px 14px', borderRadius: 8,
        background: C.activeBg, color: C.activeText, fontSize: 13,
      }}>
        Not working yet: this is where the finer searches will live.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 24px' }}>
        {FIELDS.map(([name, help, ph], i) => (
          <label key={name} style={{ display: 'block', gridColumn: i === 0 ? '1 / -1' : 'auto' }}>
            <div style={label}>{name}</div>
            <div style={hint}>{help}</div>
            <input disabled placeholder={ph} defaultValue={i === 0 ? query : ''} style={field} />
          </label>
        ))}
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={label}>Kind</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {KINDS.map(k => (
            <span key={k} style={{
              height: 32, padding: '0 14px', display: 'inline-flex', alignItems: 'center',
              border: `1px solid ${C.border}`, borderRadius: 16, fontSize: 13, color: C.muted,
            }}>{k}</span>
          ))}
        </div>
      </div>
    </Modal>
  )
}
