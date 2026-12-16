import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { HoldButton } from './HoldButton'
import { ScanningPhoto } from './ScanningPhoto'
import { complaint, note, pill, row, sheet } from './restoreSheet'

const label = name => ({ repaired: 'Repaired', sharpened: 'Sharpened' }[name]
  ?? name.replace('color', 'Color ').replace('filled', 'Version '))

/** Keeping a version also keeps the ones it was made from. */
function keeps(name, versions) {
  const earlier = versions.map(v => v.name).filter(n => !n.startsWith('color') && n !== name)
  const from = name.startsWith('color') ? earlier : name === 'sharpened' ? earlier.filter(n => n === 'repaired') : []
  return from.length
    ? `keeping it also keeps the ${from.join(' one, the ')} one and your original.`
    : 'nothing is saved until you keep one.'
}

/**
 * The versions, as they're made, with the photograph as it is now beside them.
 *
 * One large picture and a strip to switch it, rather than a grid: scratches
 * and skin tones are too small to judge in a tile, and flicking between two
 * pictures in the same place is how you tell what changed.
 */
export function RestoreResults({ before, status, more, running, busy, error, onKeep, onMore, onRemark, onNone }) {
  const [picked, setPicked] = useState(null)
  const [comparing, setComparing] = useState(false)
  const [contrast, setContrast] = useState(50)
  const natural = useNaturalSize(before)
  const versions = status.versions
  // Until somebody picks, show the first one that arrives.
  const shown = picked ?? versions[0]?.name ?? 'original'
  const choices = [{ name: 'original', url: before }, ...versions]
  const large = choices.find(c => c.name === shown) ?? choices[0]
  const isVersion = large.name !== 'original'
  const showBefore = comparing || !isVersion
  // Contrast only changes sharpened pictures and the color made from them.
  const adjustable = !!status.tones && (large.name === 'sharpened' || large.name.startsWith('color'))
  const curve = adjustable && contrast !== 50 ? status.tones[contrast] : null
  const trouble = error || status.error

  return (
    <div role="dialog" aria-modal="true" aria-label="Choose a version" style={sheet}>
      <p style={note} role="status">
        {running ? `${status.stage}… ` : ''}
        {showBefore ? 'The photo as it is now' : label(large.name)} — {keeps(large.name, versions)}
        {large.name.startsWith('filled') && !showBefore ? ' The filled part is the AI’s guess.' : ''}
        {large.name === 'sharpened' && !showBefore ? ' Some detail is the AI’s guess, but it didn’t redraw the faces.' : ''}
      </p>

      <div style={{ flex: 1, minHeight: 0, width: '100%', display: 'grid', placeItems: 'center' }}>
        {/* Both always there, one on top of the other, so holding to compare
            switches at once and nothing moves. */}
        {running && !versions.length
          ? <ScanningPhoto src={before} maxHeight={HEIGHT} />
          : <img src={before} alt="As it is now" style={picture(showBefore, natural)} />}
        {isVersion && <img src={large.url} alt={label(large.name)} style={{ ...picture(!showBefore, natural), filter: curve ? 'url(#contrast)' : undefined }} />}
        {curve && <ToneFilter curve={curve} />}
      </div>

      {trouble && <p role="alert" style={complaint}>{trouble} Your photo hasn’t been changed.</p>}

      <div style={{ ...row, flexWrap: 'nowrap', justifyContent: 'safe center', overflowX: 'auto', maxWidth: '100%' }}>
        {choices.map(({ name, url }) => (
          <button key={name} type="button" aria-pressed={name === large.name} onClick={() => setPicked(name)} style={tile(name === large.name)}>
            <img src={url} alt="" style={{ width: 92, height: 70, objectFit: 'cover', borderRadius: 4, display: 'block' }} />
            {name === 'original' ? 'Now' : label(name)}
          </button>
        ))}
        {running && (
          <div style={{ ...tile(false), cursor: 'default' }}>
            <div style={{ width: 92, height: 70, borderRadius: 4, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.08)' }}>…</div>
            Working
          </div>
        )}
      </div>

      {adjustable && (
        <label style={{ ...row, fontSize: 13 }}>
          Softer
          <input type="range" aria-label="Contrast" min="0" max="100" step="25" value={contrast} disabled={busy}
                 onChange={e => setContrast(Number(e.target.value))} />
          More contrast
        </label>
      )}

      <div style={row}>
        <HoldButton held={comparing} onHold={setComparing} disabled={!isVersion}>Hold to see before</HoldButton>
        <button type="button" onClick={onNone} disabled={busy} style={pill({ disabled: busy })}>
          <X size={15} /> {running ? 'Stop, keep none' : 'Keep none'}
        </button>
        {onRemark && !running && (
          <button type="button" onClick={onRemark} disabled={busy} style={pill({ disabled: busy })}>Change the marks</button>
        )}
        {more && !running && versions.length > 0 && (
          <button type="button" onClick={onMore} disabled={busy} style={pill({ disabled: busy })}>
            {more}
          </button>
        )}
        <button type="button" onClick={() => onKeep(large.name, adjustable ? contrast : 50)} disabled={busy || !isVersion}
                style={pill({ primary: true, disabled: busy || !isVersion })}>
          <Check size={15} /> {busy ? 'One moment…' : running ? 'Keep this one and stop' : 'Keep this one'}
        </button>
      </div>
    </div>
  )
}

const HEIGHT = 'calc(100dvh - 290px)'

/** The same curve the API applies when the version is kept, so this is what you get. */
function ToneFilter({ curve }) {
  const table = { type: 'table', tableValues: curve.map(v => v / 255).join(' ') }
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="contrast" colorInterpolationFilters="sRGB">
        <feComponentTransfer><feFuncR {...table} /><feFuncG {...table} /><feFuncB {...table} /></feComponentTransfer>
      </filter>
    </svg>
  )
}

function useNaturalSize(src) {
  const [size, setSize] = useState(null)
  useEffect(() => {
    const image = new Image()
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight })
    image.src = src
    return () => { image.onload = null }
  }, [src])
  return size
}

// Never larger than the photograph itself: a sharpened one can have twice the
// pixels, and has to sit exactly on top of it to compare them.
const picture = (visible, natural) => ({
  gridArea: '1 / 1', objectFit: 'contain',
  maxWidth: natural ? `min(100%, ${natural.width}px)` : '100%',
  maxHeight: natural ? `min(${HEIGHT}, ${natural.height}px)` : HEIGHT,
  visibility: visible ? 'visible' : 'hidden',
})

const tile = on => ({
  display: 'grid', gap: 4, justifyItems: 'center', flex: '0 0 auto', padding: 4,
  border: `2px solid ${on ? '#fff' : 'transparent'}`, borderRadius: 8,
  background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer',
})
