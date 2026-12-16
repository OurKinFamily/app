import { useState } from 'react'

/**
 * The photograph with marks over it, to paint on. Scroll zooms.
 *
 * onPick: a click chooses a spot instead of painting.
 */
export function MaskStage({ mask, src, label, brush, hidden, locked, onPick, below = 190 }) {
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [cursor, setCursor] = useState(null)
  const { size } = brush
  const { canvasRef, ready, point, begin: startStroke, draw, end } = mask

  const begin = e => {
    if (!ready || locked || hidden || e.button !== 0) return
    if (onPick) { onPick(point(e)); return }
    e.currentTarget.setPointerCapture(e.pointerId)
    startStroke(e, brush)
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

  return (
    <>
      <div
        onWheel={zoom}
        onPointerDown={begin}
        onPointerMove={e => { setCursor({ x: e.clientX, y: e.clientY }); draw(e, brush) }}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={() => setCursor(null)}
        style={{
          flex: 1, minHeight: 0, width: '100%', overflow: 'hidden',
          display: 'grid', placeItems: 'center', touchAction: 'none', userSelect: 'none', cursor: onPick ? 'crosshair' : 'none',
        }}
      >
        <div style={{
          position: 'relative', lineHeight: 0,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
        }}>
          <img src={src} alt="" draggable={false}
               style={{ display: 'block', maxWidth: 'calc(100vw - 32px)', maxHeight: `calc(100dvh - ${below}px)` }} />
          <canvas ref={canvasRef} aria-label={label}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.6, visibility: hidden ? 'hidden' : 'visible' }} />
        </div>
      </div>
      {cursor && !onPick && (
        <div style={{
          position: 'fixed', left: cursor.x - size / 2, top: cursor.y - size / 2, width: size, height: size,
          boxSizing: 'border-box', borderRadius: '50%', border: '1.5px solid #fff',
          boxShadow: '0 0 0 1px rgba(0,0,0,.6)', pointerEvents: 'none',
        }} />
      )}
    </>
  )
}
