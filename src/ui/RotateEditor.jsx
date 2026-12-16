import { useRef, useState } from 'react'
import { Check, RotateCcw, RotateCw, X } from 'lucide-react'
import { LEVEL, addTurn, tiltedSize, trimmedSize } from '../lib/turnPhoto'
import { useElementRect } from '../lib/useElementRect'
import { useLightboxKeys } from '../lib/useLightboxKeys'
import { C } from './tokens'

/**
 * Turning a photograph: a quarter at a time, by a few degrees, or freely.
 *
 * Nothing is written until Apply. A tilt leaves empty corners, so the picture
 * is trimmed to the largest rectangle without them — shown here by dimming
 * what will go, because a trim nobody mentioned looks like a bug afterwards.
 */

const STEPS = [10, 5, 1]

export function RotateEditor({ src, size, canTilt, busy, onApply, onCancel }) {
  const [turn, setTurn] = useState(LEVEL)
  const [natural, setNatural] = useState(null)
  const [error, setError] = useState(null)
  const stage = useRef(null)
  const room = useElementRect(stage, true)

  const { quarter, tilt } = turn
  const level = !quarter && !tilt
  const by = degrees => { setError(null); setTurn(t => addTurn(t, degrees)) }

  // Escape backs out of this panel rather than the whole lightbox, and the
  // arrows turn the photograph instead of moving to the next one.
  const nudge = degrees => !busy && canTilt && by(degrees)
  useLightboxKeys({
    onClose: busy ? undefined : onCancel,
    onPrev: () => nudge(-1), onNext: () => nudge(1), hasPrev: true, hasNext: true,
  })

  const apply = async () => {
    setError(null)
    try {
      await onApply({ angle: quarter + tilt, ...(size.width ? size : natural) })
    } catch (e) {
      // The quarter turn may have been saved before the tilt failed. It is in
      // the picture already, so only the tilt is still to do.
      if (e.turned) setTurn(t => ({ ...t, quarter: 0 }))
      setError('That couldn’t be saved. Try again in a moment.')
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1400, background: '#101113',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: 16, boxSizing: 'border-box', gap: 12,
    }}>
      <div ref={stage} style={{ position: 'relative', flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
        <Preview src={src} turn={turn} room={room} natural={natural} onNatural={setNatural} />
      </div>

      {canTilt && (
        <input
          type="range" min={-45} max={45} step={0.1} value={tilt} disabled={busy}
          aria-label="Tilt"
          onChange={e => { setError(null); setTurn(t => ({ ...t, tilt: Number(e.target.value) })) }}
          style={{ width: 'min(460px, 92vw)', accentColor: '#fff', cursor: 'pointer' }}
        />
      )}

      <div style={row}>
        <Step label="Rotate 90° left" onClick={() => by(-90)} busy={busy}><RotateCcw size={16} /> 90°</Step>
        {canTilt && STEPS.map(n => (
          <Step key={-n} label={`Rotate ${n}° left`} onClick={() => by(-n)} busy={busy}>−{n}°</Step>
        ))}
        <output aria-label="Angle" style={{
          minWidth: 62, textAlign: 'center', fontSize: 14, fontVariantNumeric: 'tabular-nums',
          color: level ? 'rgba(255,255,255,.4)' : '#fff',
        }}>
          {shownAngle(turn)}
        </output>
        {canTilt && [...STEPS].reverse().map(n => (
          <Step key={n} label={`Rotate ${n}° right`} onClick={() => by(n)} busy={busy}>+{n}°</Step>
        ))}
        <Step label="Rotate 90° right" onClick={() => by(90)} busy={busy}>90° <RotateCw size={16} /></Step>
      </div>

      <div role={error ? 'alert' : undefined} style={{ minHeight: 16, fontSize: 12, color: error ? '#ff9b9b' : 'rgba(255,255,255,.6)' }}>
        {error ?? (tilt ? 'The dimmed edges will be trimmed. The original is kept.' : '')}
      </div>

      <div style={row}>
        <button type="button" onClick={() => setTurn(LEVEL)} disabled={busy || level} style={button(false, busy || level)}>
          Reset
        </button>
        <button type="button" onClick={onCancel} disabled={busy} style={button(false, busy)}>
          <X size={15} /> Cancel
        </button>
        <button type="button" onClick={apply} disabled={busy || level || !natural} style={button(true, busy || level || !natural)}>
          <Check size={15} /> {busy ? 'Saving…' : 'Apply'}
        </button>
      </div>
    </div>
  )
}

/** The photograph turned, with whatever a tilt would trim dimmed. */
function Preview({ src, turn: { quarter, tilt }, room, natural, onNatural }) {
  const sideways = quarter % 180 !== 0
  const w = (sideways ? natural?.height : natural?.width) ?? 0
  const h = (sideways ? natural?.width : natural?.height) ?? 0
  const all = tiltedSize(w, h, tilt)
  const keep = trimmedSize(w, h, tilt)
  const ready = room && w > 0 && h > 0
  const scale = ready ? Math.min(1, room.width / all.w, room.height / all.h) : 0
  return (
    <>
      <img
        src={src} alt="" draggable={false}
        onLoad={e => onNatural({ width: e.target.naturalWidth, height: e.target.naturalHeight })}
        style={{
          ...centered, maxWidth: 'none',
          width: (natural?.width ?? 0) * scale, height: (natural?.height ?? 0) * scale,
          transform: `translate(-50%, -50%) rotate(${quarter + tilt}deg)`,
        }}
      />
      {ready && tilt !== 0 && (
        <div style={{
          ...centered, width: keep.w * scale, height: keep.h * scale,
          transform: 'translate(-50%, -50%)', boxSizing: 'border-box',
          outline: '1px solid rgba(255,255,255,.9)', boxShadow: '0 0 0 9999px rgba(16,17,19,.65)',
        }}>
          {/* Something straight to judge the tilt against. */}
          {[1, 2, 3].map(n => (
            <span key={n}>
              <i style={{ ...line, top: `${n * 25}%`, left: 0, width: '100%', height: 1 }} />
              <i style={{ ...line, left: `${n * 25}%`, top: 0, height: '100%', width: 1 }} />
            </span>
          ))}
        </div>
      )}
    </>
  )
}

/** −180 to 180, so one turn left reads −90° rather than 270°. */
function shownAngle({ quarter, tilt }) {
  const total = quarter + tilt
  const angle = Math.round((total > 180 ? total - 360 : total) * 10) / 10
  return `${angle > 0 ? '+' : ''}${String(angle).replace('-', '−')}°`
}

function Step({ label, onClick, busy, children }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={busy}
            style={{ ...button(false, busy), padding: '0 11px', gap: 5 }}>
      {children}
    </button>
  )
}

const row = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center' }
const centered = { position: 'absolute', left: '50%', top: '50%' }
const line = { position: 'absolute', background: 'rgba(255,255,255,.35)' }

const button = (primary, off) => ({
  display: 'inline-flex', alignItems: 'center', gap: 7,
  height: 36, padding: '0 18px', borderRadius: 18, fontSize: 13,
  border: primary ? 0 : '1px solid rgba(255,255,255,.25)',
  background: primary ? C.activeText : 'transparent',
  color: '#fff', cursor: off ? 'default' : 'pointer', opacity: off ? 0.5 : 1,
})
