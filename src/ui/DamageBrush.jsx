import { useEffect, useRef, useState } from 'react'
import { Brush, Eraser, Undo2 } from 'lucide-react'
import { HoldButton } from './HoldButton'
import { complaint, note, pill, row, sheet } from './restoreSheet'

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
  const canvasRef = useRef(null)
  const stroke = useRef(null)
  const history = useRef([])
  const [erasing, setErasing] = useState(damage)
  const [size, setSize] = useState(28)          // on screen, in pixels
  const [ready, setReady] = useState(false)
  const [undos, setUndos] = useState(0)
  const [empty, setEmpty] = useState(false)
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [cursor, setCursor] = useState(null)
  const [failed, setFailed] = useState(false)
  const [hidden, setHidden] = useState(false)   // marks out of the way, while held

  useEffect(() => {
    let current = true
    const marks = new Image()
    marks.onload = () => {
      const canvas = canvasRef.current
      if (!current || !canvas) return
      canvas.width = marks.naturalWidth
      canvas.height = marks.naturalHeight
      canvas.getContext('2d').drawImage(marks, 0, 0)
      setEmpty(isEmpty(canvas))
      setReady(true)
    }
    marks.onerror = () => { if (current) setFailed(true) }
    marks.src = marksUrl
    return () => { current = false }
  }, [marksUrl])

  const point = e => {
    const canvas = canvasRef.current
    const box = canvas.getBoundingClientRect()
    const scale = canvas.width / box.width
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, scale }
  }

  const draw = e => {
    const context = canvasRef.current.getContext('2d')
    const to = point(e)
    const from = stroke.current
    context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
    context.strokeStyle = look.color
    context.lineCap = 'round'
    context.lineWidth = size * to.scale
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
    stroke.current = to
  }

  const begin = e => {
    if (!ready || busy || hidden || e.button !== 0) return
    const canvas = canvasRef.current
    e.currentTarget.setPointerCapture(e.pointerId)
    history.current = [...history.current.slice(-14), copyOf(canvas)]
    setUndos(history.current.length)
    stroke.current = point(e)
    draw(e)
  }

  const end = () => {
    if (!stroke.current) return
    stroke.current = null
    setEmpty(isEmpty(canvasRef.current))
  }

  const replace = picture => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (picture) context.drawImage(picture, 0, 0)
    setEmpty(isEmpty(canvas))
  }

  const undo = () => {
    replace(history.current.pop())
    setUndos(history.current.length)
  }

  const clear = () => {
    history.current = [...history.current.slice(-14), copyOf(canvasRef.current)]
    setUndos(history.current.length)
    replace(null)
  }

  // Zoom towards the pointer, so the thing being looked at stays put.
  const zoom = e => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - box.left - box.width / 2
    const py = e.clientY - box.top - box.height / 2
    setView(v => {
      const next = Math.min(8, Math.max(1, v.zoom * Math.exp(-e.deltaY * 0.0015)))
      if (next === 1) return { zoom: 1, x: 0, y: 0 }
      const k = next / v.zoom
      return { zoom: next, x: px - (px - v.x) * k, y: py - (py - v.y) * k }
    })
  }

  const cannotRepair = empty && !nextIfEmpty
  const blocked = !ready || busy || cannotRepair

  return (
    <div role="dialog" aria-modal="true" aria-label={look.title} style={sheet}>
      <p style={note}>
        {look.help}{!damage && ready && empty ? ' No faces were found in this photo.' : ''}
      </p>

      <div
        onWheel={zoom}
        onPointerDown={begin}
        onPointerMove={e => { setCursor({ x: e.clientX, y: e.clientY }); if (stroke.current) draw(e) }}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={() => setCursor(null)}
        style={{
          flex: 1, minHeight: 0, width: '100%', overflow: 'hidden',
          display: 'grid', placeItems: 'center', touchAction: 'none', cursor: 'none',
        }}
      >
        <div style={{
          position: 'relative', lineHeight: 0,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
        }}>
          <img src={src} alt="" draggable={false}
               style={{ display: 'block', maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 190px)' }} />
          <canvas ref={canvasRef} aria-label={look.canvas}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.6, visibility: hidden ? 'hidden' : 'visible' }} />
        </div>
      </div>
      {cursor && (
        <div style={{
          position: 'fixed', left: cursor.x - size / 2, top: cursor.y - size / 2, width: size, height: size,
          boxSizing: 'border-box', borderRadius: '50%', border: '1.5px solid #fff',
          boxShadow: '0 0 0 1px rgba(0,0,0,.6)', pointerEvents: 'none',
        }} />
      )}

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
        <button type="button" onClick={undo} disabled={!undos} style={pill({ disabled: !undos })}>
          <Undo2 size={15} /> Undo
        </button>
        {damage && (
          <button type="button" onClick={clear} disabled={!ready || empty} style={pill({ disabled: !ready || empty })}>Erase all</button>
        )}
      </div>
      <div style={row}>
        <HoldButton held={hidden} onHold={setHidden}>{look.hide}</HoldButton>
        <button type="button" onClick={onBack} disabled={busy} style={pill({ disabled: busy })}>Back</button>
        <button type="button" disabled={blocked} style={pill({ primary: true, disabled: blocked })}
                onClick={() => onUse(canvasRef.current.toDataURL('image/png'))}>
          {busy ? 'Starting…' : (empty && nextIfEmpty) || next}
        </button>
      </div>
    </div>
  )
}

function copyOf(canvas) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  return copy
}

function isEmpty(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < data.length; i += 4) if (data[i] > 127) return false
  return true
}
