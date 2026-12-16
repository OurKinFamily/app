import { useState } from 'react'
import { Check } from 'lucide-react'

const LABELS = { original: 'Original', filled: 'Filled', repaired: 'Repaired', sharpened: 'Sharpened', color: 'Color', edited: 'Edited' }

/**
 * Original, repaired, sharpened or color: look at any of them, and choose which one is
 * the photo everywhere else.
 *
 * Looking changes nothing, so anybody may. Choosing (onUse) is for whoever may
 * repair photos, and the check mark says which one is chosen. All of them stay
 * kept, so there's nothing to confirm, unless the photo has been cropped or
 * adjusted since: those later edits would go, and that is worth a question.
 */
export function VersionSwitch({ versions, viewing, onView, onUse }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const { showing, choices } = versions
  const other = viewing !== showing

  const view = name => { setAsking(false); setError(null); onView(name) }
  const use = async () => {
    if (showing === 'edited' && !asking) { setAsking(true); return }
    setAsking(false)
    setBusy(true)
    setError(null)
    try { await onUse(viewing) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <div style={{
      position: 'absolute', right: 12, bottom: 12, left: 12, zIndex: 6, pointerEvents: 'none',
      display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', alignItems: 'center',
    }}>
      {error && <span role="alert" style={{ ...pill, background: '#fff', color: '#b3261e' }}>{error}</span>}
      {other && onUse && (
        <>
          {asking && (
            <span style={{ ...pill, background: '#fff', color: '#1f1f1f' }}>This undoes the edits made since.</span>
          )}
          <button type="button" onClick={use} disabled={busy}
                  style={{ ...pill, ...clickable, background: '#0b57d0', color: '#fff', opacity: busy ? 0.6 : 1 }}>
            {busy ? 'One moment…' : asking ? 'Show it anyway' : 'Show this one everywhere'}
          </button>
        </>
      )}
      <div role="group" aria-label="Versions of this photo"
           style={{ ...clickable, display: 'inline-flex', padding: 3, borderRadius: 18, background: 'rgba(0,0,0,.6)' }}>
        {choices.map(({ name }) => (
          <button key={name} type="button" aria-pressed={viewing === name} onClick={() => view(name)}
                  title={name === showing ? 'The one shown everywhere' : undefined}
                  style={{
                    ...pill, ...clickable,
                    background: viewing === name ? '#fff' : 'transparent',
                    color: viewing === name ? '#1f1f1f' : '#fff',
                  }}>
            {name === showing && <Check size={14} aria-label="Shown everywhere" />}
            {LABELS[name]}
          </button>
        ))}
      </div>
    </div>
  )
}

const pill = {
  display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 12px',
  border: 0, borderRadius: 15, fontSize: 12,
}
const clickable = { pointerEvents: 'auto', cursor: 'pointer' }
