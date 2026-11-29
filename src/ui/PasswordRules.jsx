import { Check, Circle } from 'lucide-react'
import { C } from './tokens'

// Long beats clever. No symbol-and-capital rules: they make passwords people
// write on a sticky note, which is the opposite of the point.
export const MIN_PASSWORD = 10

// eslint-disable-next-line react-refresh/only-export-components
export function passwordOk(password, confirm) {
  return password.length >= MIN_PASSWORD && password === confirm
}

/** The two rules, ticking green as they're met — no surprise at the button. */
export function PasswordRules({ password, confirm }) {
  const rules = [
    [`At least ${MIN_PASSWORD} characters`, password.length >= MIN_PASSWORD],
    ['Both boxes match', password.length > 0 && password === confirm],
  ]
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: '-4px 0 20px', fontSize: 14 }}>
      {rules.map(([text, met]) => (
        <li key={text} style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4,
          color: met ? '#137333' : C.muted,
        }}>
          {met ? <Check size={16} /> : <Circle size={16} />}
          {text}
        </li>
      ))}
    </ul>
  )
}
