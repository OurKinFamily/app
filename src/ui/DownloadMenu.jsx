import { useEffect, useRef } from 'react'
import { C } from './tokens'

/**
 * What kind of download — offered only as far as the viewer is allowed.
 *
 *   original  the real file, details intact (CAN_DOWNLOAD_ORIGINALS)
 *   share     a copy with every hidden detail removed (CAN_DOWNLOAD)
 *
 * The api checks the same flags; the menu only offers what will work
 * (lib/useDownloadKinds).
 * Escape and a click outside close it, like ConfirmPopover.
 */
export function DownloadMenu({ kinds, onPick, onClose, align = 'right' }) {
  const ref = useRef(null)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    const onDown = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('mousedown', onDown)
    }
  }, [onClose])

  return (
    <div ref={ref} role="menu" aria-label="Download" style={{
      position: 'absolute', top: '100%', [align]: 0, marginTop: 6, zIndex: 1300,
      width: 260, padding: 6, borderRadius: 10, background: C.bg, color: C.text,
      boxShadow: '0 4px 18px rgba(0,0,0,.22)', border: `1px solid ${C.border}`,
    }}>
      {kinds.map(k => (
        <button key={k.kind} type="button" role="menuitem"
          onClick={() => { onPick(k.kind); onClose() }}
          onMouseEnter={e => { e.currentTarget.style.background = C.hover }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
          style={{
            display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px',
            border: 0, borderRadius: 7, background: 'transparent', cursor: 'pointer', font: 'inherit',
          }}>
          <div style={{ fontSize: 13.5, fontWeight: 500 }}>
            {k.label}
            {k.safe && (
              <span style={{
                marginLeft: 8, padding: '0 6px', borderRadius: 8, fontSize: 10.5, fontWeight: 600,
                letterSpacing: '.04em', lineHeight: '16px', display: 'inline-block', verticalAlign: 1,
                background: '#e6f4ea', color: '#137333',
              }}>SAFE</span>
            )}
          </div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{k.detail}</div>
        </button>
      ))}
    </div>
  )
}
