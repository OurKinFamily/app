import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { C } from './tokens'
import { AuthMosaic } from './AuthMosaic'

/**
 * The frame every sign-in page shares: the wordmark, one card, a quiet footer.
 *
 * Sized up from the rest of the app on purpose. The people being invited are
 * mostly not the people who built it — larger type and 48px targets are the
 * difference between "I signed in" and a phone call asking how.
 */
export function AuthShell({ title, subtitle, children, footer, backdrop = <AuthMosaic /> }) {
  // Every sign-in page sits on the family photographs. Pass backdrop={null}
  // for the plain grey version. Over the photographs, words outside the card
  // turn white.
  const outside = backdrop ? '#fff' : C.text
  return (
    <div style={{
      position: 'relative', isolation: 'isolate',
      minHeight: '100vh', background: backdrop ? '#0b0d10' : C.surface, color: C.text,
      font: '16px/1.5 "Google Sans", Roboto, system-ui, sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      // Fluid rather than breakpoints: full spacing on a desktop, shrinking
      // smoothly as the window narrows so a phone keeps its width for the form.
      padding: 'clamp(24px, 6vw, 48px) clamp(10px, 3vw, 16px) 32px', boxSizing: 'border-box',
    }}>
      {backdrop && <div style={{ position: 'absolute', inset: 0, zIndex: -1 }}>{backdrop}</div>}
      <Link to="/auth/login" style={{
        fontSize: 30, letterSpacing: '-0.01em', color: outside,
        textDecoration: 'none', marginBottom: 28,
        textShadow: backdrop ? '0 2px 16px rgba(0,0,0,.5)' : 'none',
      }}>
        ourkin
      </Link>

      <main style={{
        width: '100%', maxWidth: 420, boxSizing: 'border-box',
        background: C.bg, border: `1px solid ${C.border}`, borderRadius: 20,
        padding: 'clamp(22px, 6vw, 32px) clamp(16px, 5vw, 28px) clamp(18px, 5vw, 28px)',
        boxShadow: backdrop ? '0 18px 60px rgba(0,0,0,.45)' : 'none',
      }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 400 }}>{title}</h1>
        {subtitle && (
          <p style={{ margin: '8px 0 0', color: C.muted, fontSize: 15 }}>{subtitle}</p>
        )}
        <div style={{ marginTop: 24 }}>{children}</div>
      </main>

      {footer && (
        <div style={{
          marginTop: 20, fontSize: 14, textAlign: 'center', maxWidth: 420,
          color: backdrop ? 'rgba(255,255,255,.85)' : C.muted,
          // Links out here sit on the photographs, where blue disappears.
          '--auth-link': backdrop ? '#fff' : C.activeText,
          '--auth-link-line': backdrop ? 'underline' : 'none',
          textShadow: backdrop ? '0 1px 10px rgba(0,0,0,.6)' : 'none',
        }}>
          {footer}
        </div>
      )}
    </div>
  )
}

const inputStyle = {
  width: '100%', boxSizing: 'border-box', height: 48, padding: '0 14px',
  border: `1px solid ${C.border}`, borderRadius: 12,
  font: 'inherit', fontSize: 16, color: C.text, background: C.bg,
}

function Label({ text, hint, children }) {
  return (
    <label style={{ display: 'block', marginBottom: 18 }}>
      <span style={{ display: 'block', fontSize: 14, color: C.muted, marginBottom: 6 }}>
        {text}
      </span>
      {children}
      {hint && (
        <span style={{ display: 'block', fontSize: 13, color: C.muted, marginTop: 6 }}>
          {hint}
        </span>
      )}
    </label>
  )
}

/** A plain labelled input. 16px text so phones don't zoom in on focus. */
export function AuthField({ label, hint, readOnly, ...props }) {
  return (
    <Label text={label} hint={hint}>
      <input
        {...props}
        readOnly={readOnly}
        style={{ ...inputStyle, ...(readOnly ? { background: C.surface, color: C.muted } : {}) }}
      />
    </Label>
  )
}

/**
 * A password input with a show/hide eye.
 *
 * Being able to see what you typed matters more than the dots do, for anyone
 * typing a new password on a phone keyboard they don't trust.
 */
export function PasswordField({ label, hint, ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <Label text={label} hint={hint}>
      <span style={{ position: 'relative', display: 'block' }}>
        <input {...props} type={shown ? 'text' : 'password'}
               style={{ ...inputStyle, paddingRight: 52 }} />
        <button
          type="button"
          onClick={() => setShown(v => !v)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          style={{
            position: 'absolute', right: 2, top: 2, width: 44, height: 44,
            display: 'grid', placeItems: 'center', border: 0, borderRadius: 10,
            background: 'transparent', color: C.muted, cursor: 'pointer',
          }}
        >
          {shown ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </span>
    </Label>
  )
}

/** The one big button at the bottom of each card. */
export function AuthButton({ children, disabled, ...props }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      {...props}
      style={{
        width: '100%', height: 48, marginTop: 6, border: 0, borderRadius: 24,
        font: 'inherit', fontSize: 16, fontWeight: 500,
        background: disabled ? C.border : C.activeText,
        color: disabled ? C.muted : '#fff',
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </button>
  )
}

/** A line of news above the form: something went wrong, or something worked. */
export function Notice({ tone = 'error', children }) {
  const error = tone === 'error'
  const Icon = error ? AlertCircle : CheckCircle2
  return (
    <div role={error ? 'alert' : 'status'} style={{
      display: 'flex', gap: 10, alignItems: 'flex-start',
      padding: '12px 14px', marginBottom: 20, borderRadius: 12, fontSize: 15,
      background: error ? '#fce8e6' : '#e6f4ea',
      color: error ? '#a50e0e' : '#137333',
    }}>
      <Icon size={20} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  )
}

export function TextLink({ to, children }) {
  return (
    <Link to={to} style={{
      color: `var(--auth-link, ${C.activeText})`,
      textDecoration: 'var(--auth-link-line, none)', fontWeight: 500,
    }}>
      {children}
    </Link>
  )
}
