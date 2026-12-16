import { useState } from 'react'
import { Brush, Eraser, MousePointerClick, Undo2 } from 'lucide-react'
import { PICK_SIZE, pickHole } from '../lib/pickHole'
import { HoldButton } from './HoldButton'
import { MaskStage } from './MaskStage'
import { complaint, note, pill, row, sheet } from './restoreSheet'
import { load, useMaskCanvas } from './useMaskCanvas'

const GREEN = [0, 200, 90]
const TOOLS = [
  ['pick', 'Click the hole', MousePointerClick],
  ['paint', 'Paint', Brush],
  ['erase', 'Erase', Eraser],
]

/**
 * Mark what is missing from a photograph, and say what belongs there.
 *
 * Faces can't be marked: what the AI draws is a guess, and a guessed face is
 * not a person anybody knew. The api leaves them out again on its side.
 */
export function HoleBrush({ src, facesUrl, initial, busy, error, onUse, onBack }) {
  const mask = useMaskCanvas({ blockedUrl: facesUrl, initial: initial.marks, color: `rgb(${GREEN})` })
  const [tool, setTool] = useState(initial.marks ? 'paint' : 'pick')
  const [size, setSize] = useState(40)
  const [hidden, setHidden] = useState(false)
  const [text, setText] = useState(initial.text)
  const [trouble, setTrouble] = useState(null)

  const pick = async ({ x, y }) => {
    const { width, height } = mask.canvasRef.current
    setTrouble(null)
    try {
      const marks = await marksAt(src, x / width, y / height)
      if (!mask.canvasRef.current) return
      if (marks) mask.add(marks)
      else setTrouble('That’s most of the photo. Paint the missing part instead.')
    } catch {
      setTrouble('The photo couldn’t be read. Paint the missing part instead.')
    }
  }

  const blocked = !mask.ready || busy || mask.empty || !text.trim()
  const complaints = error || trouble || (mask.failed && 'The faces couldn’t be loaded. Go back and try again.')

  return (
    <form role="dialog" aria-modal="true" aria-label="Fill a missing piece" style={sheet}
          onSubmit={e => { e.preventDefault(); if (!blocked) onUse(mask.result(), text.trim()) }}>
      <p style={note}>
        Mark the missing part, going a little past its edge. Faces can’t be marked. Scroll to zoom.
      </p>

      <MaskStage mask={mask} src={src} label="The missing part" brush={{ erasing: tool === 'erase', size }} below={245}
                 hidden={hidden} locked={busy} onPick={tool === 'pick' ? pick : undefined} />

      {complaints && <p role="alert" style={complaint}>{complaints}</p>}

      <div style={row}>
        {TOOLS.map(([name, label, Icon]) => (
          <button key={name} type="button" aria-pressed={tool === name} onClick={() => setTool(name)} style={pill({ on: tool === name })}>
            <Icon size={15} /> {label}
          </button>
        ))}
        <label style={{ ...row, fontSize: 13, opacity: tool === 'pick' ? 0.5 : 1 }}>
          Brush size
          <input type="range" min="6" max="200" value={size} disabled={tool === 'pick'} onChange={e => setSize(Number(e.target.value))} />
        </label>
        <button type="button" onClick={mask.undo} disabled={!mask.undos} style={pill({ disabled: !mask.undos })}>
          <Undo2 size={15} /> Undo
        </button>
        <HoldButton held={hidden} onHold={setHidden}>Hold to hide the marks</HoldButton>
      </div>
      <div style={{ ...row, width: '100%' }}>
        <input
          aria-label="What belongs there" value={text} maxLength={500} disabled={busy} onChange={e => setText(e.target.value)}
          placeholder="What belongs there? A short answer works best: his other shoulder"
          style={{
            flex: '0 1 480px', minWidth: 0, height: 36, padding: '0 14px', borderRadius: 18, boxSizing: 'border-box',
            border: '1px solid rgba(255,255,255,.35)', background: 'rgba(255,255,255,.08)', color: '#fff', font: 'inherit', fontSize: 13,
          }}
        />
        <button type="button" onClick={onBack} disabled={busy} style={pill({ disabled: busy })}>Cancel</button>
        <button type="submit" disabled={blocked} style={pill({ primary: true, disabled: blocked })}>
          {busy ? 'Starting…' : 'Fill it, three versions'}
        </button>
      </div>
    </form>
  )
}

/** Marks for the hole at a spot (0 to 1 across and down), as a small canvas, or null. */
async function marksAt(src, x, y) {
  const photo = await load(src)
  const scale = Math.min(1, PICK_SIZE / Math.max(photo.naturalWidth, photo.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(photo.naturalWidth * scale)
  canvas.height = Math.round(photo.naturalHeight * scale)
  const context = canvas.getContext('2d')
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  const picture = context.getImageData(0, 0, canvas.width, canvas.height)
  const inside = (share, length) => Math.min(length - 1, Math.max(0, Math.floor(share * length)))
  const hole = pickHole(picture, inside(x, canvas.width), inside(y, canvas.height))
  if (!hole) return null
  hole.forEach((on, i) => picture.data.set(on ? [...GREEN, 255] : [0, 0, 0, 0], i * 4))
  context.putImageData(picture, 0, 0)
  return canvas
}
