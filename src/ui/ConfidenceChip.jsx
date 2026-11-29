/**
 * How sure the archive is of a photo's date — shown only when it's worth
 * doubting. A high-confidence date is the ordinary case, and badging every
 * photo would train people to stop noticing the badge; so high gets nothing,
 * and medium and low get a chip beside the date. Where the date came from
 * (EXIF, filename, a guess…) is in the tooltip.
 */
const LOOKS = {
  medium: { bg: '#fef7e0', fg: '#8a5300' },   // amber
  low: { bg: '#fce8e6', fg: '#b3261e' },      // red
}

export function ConfidenceChip({ confidence, source }) {
  const look = LOOKS[confidence]
  if (!look) return null
  return (
    <span
      title={source ? `${confidence} confidence — from ${source}` : `${confidence} confidence`}
      style={{
        display: 'inline-block', marginLeft: 8, padding: '0 7px', borderRadius: 9,
        fontSize: 11, fontWeight: 500, lineHeight: '17px', verticalAlign: 1,
        background: look.bg, color: look.fg, textTransform: 'capitalize',
      }}
    >
      {confidence}
    </span>
  )
}
