const TIME = /(\d+):(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(\d+):(\d{2}):(\d{2})[.,](\d{3})/

/** WebVTT (or SRT) text -> [{start, end, text}] in seconds. Blocks without a
 * timing line, or with no words, are skipped. */
export function parseVtt(text) {
  const secs = (h, m, s, ms) => +h * 3600 + +m * 60 + +s + +ms / 1000
  const cues = []
  for (const block of text.replace(/\r/g, '').split(/\n\n+/)) {
    const lines = block.split('\n')
    const at = lines.findIndex(l => TIME.test(l))
    if (at < 0) continue
    const t = lines[at].match(TIME)
    const words = lines.slice(at + 1).join(' ').trim()
    if (words) cues.push({ start: secs(t[1], t[2], t[3], t[4]), end: secs(t[5], t[6], t[7], t[8]), text: words })
  }
  return cues
}

/** Seconds -> 'm:ss', or 'h:mm:ss' from an hour on. */
export function stamp(sec) {
  const s = Math.floor(sec)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${Math.floor(s / 60)}:${ss}`
}
