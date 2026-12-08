import { useEffect, useRef, useState } from 'react'
import { useCan } from '../contexts/MeContext'
import { parseVtt, stamp } from '../lib/vtt'

/**
 * A sound recording in the lightbox: an interview, a tape.
 *
 * There is nothing to look at, so the transcript does the looking. The title
 * card sits small at the top, the player under it, and the transcript fills
 * the rest — the line being spoken lit and kept in view, and any line a click
 * away from being heard. Reading along is how an hour-long interview becomes
 * something you can actually find your way around.
 *
 * The transcript is the same WebVTT the api serves videos as captions
 * (/media/vtt/<path>), parsed here rather than handed to a <track>, because
 * <audio> draws no captions.
 */
export function DetailAudio(props) {
  return useCan('CAN_PLAY_AUDIO')
    ? <PlayableAudio {...props} />
    : <Card poster={props.poster} note="Recordings aren't open to you yet." />
}

function Card({ poster, note }) {
  return (
    <div style={WRAP}>
      {poster && <img src={poster} alt="" style={POSTER} />}
      {note && <div role="note" style={{ color: '#ddd', fontSize: 14 }}>{note}</div>}
    </div>
  )
}

function PlayableAudio({ src, poster, subtitleUrl }) {
  const ref = useRef(null)
  const listRef = useRef(null)
  const [now, setNow] = useState(0)
  const [failedSrc, setFailedSrc] = useState(null)
  const cues = useCues(subtitleUrl)
  const active = cues ? cues.findIndex(c => now >= c.start && now < c.end) : -1

  // Keep the spoken line in view, unless the reader has scrolled away to look
  // at something else — then leave them be until they come back near it.
  useEffect(() => {
    const box = listRef.current
    const el = box?.querySelector(`[data-cue="${active}"]`)
    if (!el) return
    const off = el.offsetTop - box.scrollTop
    if (off > -40 && off < box.clientHeight + 40) {
      box.scrollTo({ top: el.offsetTop - box.clientHeight / 3, behavior: 'smooth' })
    }
  }, [active])

  function seek(t) {
    const el = ref.current
    if (!el) return
    el.currentTime = t
    el.play().catch(() => {})
  }

  return (
    <div style={WRAP}>
      {poster && <img src={poster} alt="" style={{ ...POSTER, maxHeight: cues?.length ? 180 : 420 }} />}
      <audio
        key={src}
        ref={ref}
        src={src}
        controls
        preload="metadata"
        onTimeUpdate={e => setNow(e.currentTarget.currentTime)}
        onError={() => setFailedSrc(src)}
        style={{ width: 'min(640px, 100%)', flexShrink: 0 }}
      />
      {failedSrc === src && (
        <div role="alert" style={{ color: '#f3c1c1', fontSize: 14 }}>
          This recording won&apos;t play. It may not be open to you, or the file is missing.
        </div>
      )}
      {cues?.length > 0 && (
        <div ref={listRef} style={LIST} aria-label="Transcript">
          {cues.map((c, i) => (
            <button key={i} type="button" data-cue={i} onClick={() => seek(c.start)}
                    style={{ ...LINE, ...(i === active ? ON : null) }}>
              <span style={STAMP}>{stamp(c.start)}</span>
              <span>{c.text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** The transcript's cues, or null while there is none (or none yet). */
function useCues(url) {
  const [got, setGot] = useState(null)
  useEffect(() => {
    if (!url) return undefined
    let live = true
    fetch(url)
      .then(r => (r.ok ? r.text() : ''))
      .then(t => { if (live) setGot({ url, cues: parseVtt(t) }) })
      .catch(() => {})
    return () => { live = false }
  }, [url])
  return got && got.url === url ? got.cues : null
}

// White-on-dark: the lightbox panel is near-black whatever the theme.
const WRAP = {
  width: '100%', height: '100%', minHeight: 0, boxSizing: 'border-box',
  padding: '56px 72px 24px', display: 'flex', flexDirection: 'column',
  alignItems: 'center', gap: 14,
}
const POSTER = { maxWidth: '100%', borderRadius: 8, objectFit: 'contain', flexShrink: 0 }
const LIST = {
  flex: 1, minHeight: 0, overflowY: 'auto', width: 'min(760px, 100%)',
  display: 'flex', flexDirection: 'column', gap: 2, paddingRight: 6,
}
const LINE = {
  display: 'flex', gap: 12, textAlign: 'left', border: 0, borderRadius: 6,
  padding: '6px 10px', background: 'transparent', color: '#cfcfcf',
  font: 'inherit', fontSize: 15, lineHeight: 1.45, cursor: 'pointer',
}
const ON = { background: 'rgba(255,255,255,0.12)', color: '#fff' }
const STAMP = { color: '#8a8a8a', fontSize: 12, fontVariantNumeric: 'tabular-nums', paddingTop: 3, minWidth: 44 }
