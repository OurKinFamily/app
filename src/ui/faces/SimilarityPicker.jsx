import { C } from '../tokens'

/**
 * "At least N% alike" — how close a face has to be before a sweep offers it.
 *
 * Every 2.5 points across the useful range. The difference between 45% and
 * 50% on a sweep of 16,000 faces is thousands of results, so the steps that
 * matter are small ones. Above 60% they widen: by then the question is "only
 * the obvious ones", and half a point stops meaning anything.
 */
const STEPS = [
  0.30, 0.325, 0.35, 0.375, 0.40, 0.425, 0.45, 0.475,
  0.50, 0.525, 0.55, 0.575, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90,
]

export function SimilarityPicker({ value, onChange }) {
  return (
    <label style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      fontSize: 12.5, color: C.muted,
    }}>
      At least
      <select
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{
          height: 30, borderRadius: 15, padding: '0 8px', fontSize: 12.5,
          border: `1px solid ${C.border}`, background: C.bg, color: C.text,
        }}
      >
        {STEPS.map(v => (
          <option key={v} value={v}>{+(v * 100).toFixed(1)}% alike</option>
        ))}
      </select>
    </label>
  )
}
