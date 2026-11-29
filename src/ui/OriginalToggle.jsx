import { useState } from 'react'
import { Eye, EyeOff, Undo2 } from 'lucide-react'

/**
 * "This photograph has been edited — here is what it looked like before."
 *
 * Appears whenever an original is kept: after a repair, a crop or a light
 * adjustment (one original per photograph, kept on its first edit). It stays
 * visible rather than hiding until hover: a viewer who doesn't know to look
 * for it is exactly the one who should be told the picture was changed.
 *
 * Quiet when off, plain when on — while the original is showing the label
 * spells it out, because an edited photograph and its original can look
 * nearly identical. Someone allowed to (onUseOriginal) can then put the
 * original back, undoing every crop, light change and repair at once; it asks
 * first, because that is a lot to undo with one click.
 */
export function OriginalToggle({ showing, onToggle, onUseOriginal }) {
  const [asking, setAsking] = useState(false)
  const pill = {
    display: 'inline-flex', alignItems: 'center', gap: 6, height: 30,
    border: 0, borderRadius: 15, cursor: 'pointer', fontSize: 12,
  }
  return (
    <div style={{ position: 'absolute', right: 12, bottom: 12, zIndex: 6, display: 'flex', gap: 8 }}>
      {showing && onUseOriginal && (asking ? (
        <span style={{ ...pill, cursor: 'default', padding: '0 4px 0 12px', background: '#fff', color: '#1f1f1f' }}>
          Undo every edit to this photo?
          <button type="button" onClick={() => { setAsking(false); onUseOriginal() }}
                  style={{ ...pill, padding: '0 10px', background: '#0b57d0', color: '#fff' }}>Yes</button>
          <button type="button" onClick={() => setAsking(false)}
                  style={{ ...pill, padding: '0 10px', background: 'transparent', color: '#1f1f1f' }}>No</button>
        </span>
      ) : (
        <button type="button" onClick={() => setAsking(true)}
                style={{ ...pill, padding: '0 12px', background: '#fff', color: '#1f1f1f' }}>
          <Undo2 size={15} /> Use the original
        </button>
      ))}
      <button
        type="button"
        onClick={onToggle}
        title={showing
          ? 'Showing the original — click for the edited version'
          : 'This photograph has been edited. Click to see the original.'}
        aria-label={showing ? 'Show the edited version' : 'Show the original'}
        aria-pressed={showing}
        style={{
          ...pill, justifyContent: 'center',
          padding: showing ? '0 12px' : 0,
          width: showing ? 'auto' : 30,
          background: showing ? '#fff' : 'rgba(0,0,0,.55)',
          color: showing ? '#1f1f1f' : '#fff',
        }}
      >
        <Eye size={15} />
        {showing && 'Original'}
      </button>
    </div>
  )
}

/**
 * Lower-left of a photo that's hidden from the gallery, so whoever is
 * looking at it (from Hidden, or with hidden photos included) knows.
 * Lives here beside the original toggle: the two corner markers of the
 * picture, drawn the same way.
 */
export function HiddenBadge() {
  return (
    <span style={{
      position: 'absolute', left: 12, bottom: 12, zIndex: 6,
      display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px',
      borderRadius: 15, fontSize: 12, background: 'rgba(0,0,0,.55)', color: '#fff',
    }}>
      <EyeOff size={15} /> Hidden
    </span>
  )
}
