import { useEffect } from 'react'
import { Eye } from 'lucide-react'
import { pill } from './restoreSheet'

/**
 * Shows something only while it's held, by the button or by the H key.
 *
 * Held rather than toggled: letting go always brings back the picture being
 * decided about. The key is there so the pointer can stay on the spot being
 * looked at.
 */
export function HoldButton({ children, held, onHold, disabled = false }) {
  useEffect(() => {
    if (disabled) return undefined
    // Not while typing: what belongs in a hole may well have an h in it.
    const typing = e => e.target.matches?.('input:not([type=range]), textarea')
    const isKey = e => !typing(e) && e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey
    const down = e => { if (isKey(e) && !e.repeat) onHold(true) }
    const up = e => { if (e.key.toLowerCase() === 'h') onHold(false) }
    // Switching windows mid-hold means the release is never heard.
    const release = () => onHold(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
      release()
    }
  }, [disabled, onHold])

  return (
    <button
      type="button"
      disabled={disabled}
      title="Or hold the H key"
      aria-pressed={held}
      onPointerDown={() => onHold(true)}
      onPointerUp={() => onHold(false)}
      onPointerLeave={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onContextMenu={e => e.preventDefault()}   // a long press on a phone
      style={{ ...pill({ on: held, disabled }), touchAction: 'none', userSelect: 'none' }}
    >
      <Eye size={15} /> {children}
    </button>
  )
}
