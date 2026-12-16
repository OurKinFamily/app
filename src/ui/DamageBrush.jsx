import { useState } from 'react'
import { Brush, Eraser, Undo2 } from 'lucide-react'
import { HoldButton } from './HoldButton'
import { MaskStage } from './MaskStage'
import { complaint, note, pill, row, sheet } from './restoreSheet'
import { useMaskCanvas } from './useMaskCanvas'

const KINDS = {
  damage: {
    title: 'Check the damage', canvas: 'Marked damage', color: 'rgb(255,40,40)', paint: 'Mark damage',
    hide: 'Hold to hide the marks',
    help: 'Only the red parts will be repaired. Erase anything that isn’t damage, like pins, buttons or straps. Scroll to zoom.',
  },
  faces: {
    title: 'Check the faces', canvas: 'Protected faces', color: 'rgb(40,210,90)', paint: 'Protect more',
    hide: 'Hold to hide the green',
    help: 'The AI won’t redraw anything green. Paint over any face it missed, even blurry ones in the background. Scroll to zoom.',
  },
}

/**
 * What the detector found, to be corrected by hand: damage in red, before a
 * repair, or faces in green, before sharpening.
 *
 * Faces can only be added to, never uncovered: a face the AI may redraw is
 * the one mistake this must not allow.
 *
 * Only what's red is replaced, so this is where a lapel pin or a strap that
 * looks like a scratch gets saved. Starts on the eraser, because taking marks
 * off is most of the work. Scroll zooms.
 */
export function DamageBrush({ kind, src, marksUrl, next, nextIfEmpty, busy, error, onUse, onBack }) {
  const look = KINDS[kind]
  const damage = kind === 'damage'
  const mask = useMaskCanvas({ marksUrl, color: look.color })
  const { ready, failed, empty, undos } = mask
  const [erasing, setErasing] = useState(damage)
  const [size, setSize] = useState(28)          // on screen, in pixels
  const [hidden, setHidden] = useState(false)   // marks out of the way, while held

  const cannotRepair = empty && !nextIfEmpty
  const blocked = !ready || busy || cannotRepair

  return (
    <div role="dialog" aria-modal="true" aria-label={look.title} style={sheet}>
      <p style={note}>
        {look.help}{!damage && ready && empty ? ' No faces were found in this photo.' : ''}
      </p>

      <MaskStage mask={mask} src={src} label={look.canvas} brush={{ erasing, size }} hidden={hidden} locked={busy} />

      {(error || failed) && <p role="alert" style={complaint}>{error || 'The marks couldn’t be loaded. Go back and try again.'}</p>}
      {cannotRepair && <p style={note}>Nothing is marked. Paint over some damage to repair it.</p>}

      <div style={row}>
        {damage && (
          <button type="button" aria-pressed={erasing} onClick={() => setErasing(true)} style={pill({ on: erasing })}>
            <Eraser size={15} /> Erase marks
          </button>
        )}
        <button type="button" aria-pressed={!erasing} onClick={() => setErasing(false)} style={pill({ on: !erasing })}>
          <Brush size={15} /> {look.paint}
        </button>
        <label style={{ ...row, fontSize: 13 }}>
          Brush size
          <input type="range" min="6" max="140" value={size} onChange={e => setSize(Number(e.target.value))} />
        </label>
        <button type="button" onClick={mask.undo} disabled={!undos} style={pill({ disabled: !undos })}>
          <Undo2 size={15} /> Undo
        </button>
        {damage && (
          <button type="button" onClick={mask.clear} disabled={!ready || empty} style={pill({ disabled: !ready || empty })}>Erase all</button>
        )}
      </div>
      <div style={row}>
        <HoldButton held={hidden} onHold={setHidden}>{look.hide}</HoldButton>
        <button type="button" onClick={onBack} disabled={busy} style={pill({ disabled: busy })}>Back</button>
        <button type="button" disabled={blocked} style={pill({ primary: true, disabled: blocked })}
                onClick={() => onUse(mask.result())}>
          {busy ? 'Starting…' : (empty && nextIfEmpty) || next}
        </button>
      </div>
    </div>
  )
}
