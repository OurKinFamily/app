import { C } from './tokens'

/** The dark full-screen ground the marking and choosing steps share. */
export const sheet = {
  position: 'fixed', inset: 0, zIndex: 1400,
  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
  padding: 16, boxSizing: 'border-box',
  background: 'rgba(16,17,19,.97)', color: '#fff',
}

export const row = {
  display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center',
}

export const pill = ({ primary, on, disabled } = {}) => ({
  display: 'inline-flex', alignItems: 'center', gap: 7,
  height: 36, padding: '0 16px', borderRadius: 18, fontSize: 13,
  border: primary ? 0 : '1px solid rgba(255,255,255,.25)',
  background: primary ? C.activeText : on ? 'rgba(255,255,255,.22)' : 'transparent',
  color: '#fff', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1,
})

export const note = { margin: 0, fontSize: 13, color: 'rgba(255,255,255,.75)', textAlign: 'center' }
export const complaint = { margin: 0, fontSize: 13, color: '#f28b82', textAlign: 'center' }
