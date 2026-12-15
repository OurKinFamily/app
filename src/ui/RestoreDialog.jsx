import { useState } from 'react'
import { Modal } from './Modal'
import { C } from './tokens'

const CHOICES = [
  ['repair', 'Repair', 'Removes scratches, creases and spots.'],
  ['sharpen', 'Sharpen', 'Clears up fading and blur. Some detail, like leaves and fabric, is the AI’s guess. It doesn’t redraw faces.'],
  ['color', 'Colorize', 'Makes three color versions to choose from.'],
]
const TOO_LARGE = 'This scan is already large, and sharpening would make it softer.'

/** What should be done to this photograph? Any of the three, always in this order. */
export function RestoreDialog({ initial, tooLarge, busy, error, onChoose, onClose }) {
  const [steps, setSteps] = useState(initial.steps)
  const [colors, setColors] = useState(initial.colors)
  const toggle = step => setSteps(now => CHOICES.map(([value]) => value)
    .filter(value => (value === step ? !now.includes(value) : now.includes(value))))
  const color = steps.includes('color')
  const blocked = busy || !steps.length

  return (
    <Modal
      title="Repair, sharpen or colorize"
      onClose={busy ? undefined : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={busy} style={button(false, busy)}>Cancel</button>
        <button type="submit" form="restore-choices" disabled={blocked} style={button(true, blocked)}>
          {steps.includes('repair') ? 'Find the damage' : steps.includes('sharpen') ? 'Find the faces' : 'Colorize'}
        </button>
      </>}
    >
      <form id="restore-choices" onSubmit={e => { e.preventDefault(); onChoose({ steps, colors }) }}>
        <fieldset disabled={busy} style={{ border: 0, margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          {CHOICES.map(([value, label, help]) => {
            const on = steps.includes(value)
            const off = value === 'sharpen' && tooLarge
            return (
              <label key={value} style={{
                display: 'flex', gap: 10, padding: '10px 12px', borderRadius: 10,
                cursor: off ? 'default' : 'pointer', opacity: off ? 0.6 : 1,
                border: `1px solid ${on ? C.activeText : C.border}`,
                background: on ? C.activeBg : C.bg,
              }}>
                <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(value)} style={{ marginTop: 3 }} />
                <span>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{label}</span>
                  <span style={hint}>{off ? TOO_LARGE : help}</span>
                </span>
              </label>
            )
          })}
          {color && (
            <label style={{ display: 'grid', gap: 4, marginTop: 8, fontSize: 13, fontWeight: 500 }}>
              The year, and any colors you know
              <input
                value={colors} maxLength={500} onChange={e => setColors(e.target.value)}
                placeholder="1958, green sofa, navy dress, fair skin"
                style={{
                  height: 36, padding: '0 10px', borderRadius: 8, font: 'inherit', fontWeight: 400,
                  border: `1px solid ${C.border}`, background: C.bg, color: C.text,
                }}
              />
              <span style={{ ...hint, fontWeight: 400 }}>This helps a lot. Anything you leave out is the AI’s guess.</span>
            </label>
          )}
        </fieldset>
      </form>
      {error && <p role="alert" style={{ color: '#b3261e', fontSize: 13, margin: '12px 0 0' }}>{error}</p>}
    </Modal>
  )
}

const hint = { fontSize: 12.5, lineHeight: 1.45, color: C.muted }

const button = (primary, busy) => ({
  height: 36, padding: '0 16px', borderRadius: 18, fontSize: 13,
  border: primary ? 0 : `1px solid ${C.border}`,
  background: primary ? C.activeText : C.bg, color: primary ? '#fff' : C.text,
  cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1,
})
