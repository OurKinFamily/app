import { useEffect, useState } from 'react'
import { Check, Copy, Search } from 'lucide-react'
import { Modal } from '../../Modal'
import { Avatar } from '../../Avatar'
import { Field } from '../../Field'
import { C } from '../../tokens'
import { Pill } from './UserBits'
import { searchPeople } from '../../../lib/api'
import { createInvite } from '../../../lib/auth'
import { getRoles } from '../../../lib/permissions'

/**
 * Invite someone: their email, and who they are in the tree.
 *
 * The person is required — every account belongs to someone in the tree.
 * Roles and what they can see are picked here too (Family and Immediate
 * family to start), so the account arrives ready; Everyone's basics come with
 * every account anyway. The invitation is emailed from
 * Stephen (api: app.services.email); the finished dialog says whether it went,
 * and always shows the link too, to copy and send by hand if it didn't.
 */
export function InviteDialog({ onClose }) {
  const [email, setEmail] = useState('')
  const [q, setQ] = useState('')
  const [people, setPeople] = useState([])
  const [person, setPerson] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [link, setLink] = useState(null)
  const [emailed, setEmailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [roles, setRoles] = useState([])
  const [picked, setPicked] = useState(() => new Set())
  const [sees, setSees] = useState('immediate_family')

  // The roles to offer — not Everyone, which every account has. Family is
  // ticked to start: the usual invitation.
  useEffect(() => {
    getRoles().then(r => {
      const list = (r || []).filter(x => !x.everyone)
      setRoles(list)
      const family = list.find(x => x.name === 'Family')
      if (family) setPicked(new Set([family.id]))
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (q.trim().length < 2) return undefined
    let live = true
    const t = setTimeout(() => {
      searchPeople(q.trim()).then(r => { if (live) setPeople(r.slice(0, 8)) }).catch(() => {})
    }, 200)
    return () => { live = false; clearTimeout(t) }
  }, [q])

  async function send() {
    setBusy(true)
    setError(null)
    const res = await createInvite(email.trim(), person.id, [...picked], sees === 'self' ? [] : [sees])
    setBusy(false)
    if (res.ok) { setLink(res.data.link); setEmailed(!!res.data.emailed) }
    else setError(res.error)
  }

  if (link) {
    return (
      <Modal title={emailed ? 'Invitation sent' : 'Invitation ready'} onClose={onClose}
             footer={<Pill primary onClick={onClose}>Done</Pill>}>
        <p style={{ margin: '0 0 12px', fontSize: 14 }}>
          {emailed
            ? <>An invitation is on its way to {person.name} at {email}. If it doesn&rsquo;t turn up, send them this link yourself:</>
            : <>The email didn&rsquo;t go, so send {person.name} ({email}) this link yourself:</>}
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 10, borderRadius: 10,
                      background: C.surface, fontSize: 12.5, wordBreak: 'break-all' }}>
          <span style={{ flex: 1, fontFamily: 'ui-monospace, monospace' }}>{link}</span>
          <button type="button" aria-label="Copy link"
                  onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true))}
                  style={{ border: 0, background: 'none', cursor: 'pointer', color: C.activeText, padding: 4 }}>
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
      </Modal>
    )
  }

  const shown = q.trim().length < 2 ? [] : people
  return (
    <Modal title="Invite someone" onClose={onClose}
           footer={<>
             <Pill onClick={onClose}>Cancel</Pill>
             <Pill primary onClick={() => !busy && email.includes('@') && person && send()}>
               {busy ? 'Sending…' : 'Send invite'}
             </Pill>
           </>}>
      {error && <p role="alert" style={{ margin: '0 0 12px', color: '#a50e0e', fontSize: 13.5 }}>{error}</p>}
      <Field label="Their email" value={email} onChange={setEmail} autoFocus placeholder="name@example.com" />
      <span style={{ display: 'block', fontSize: 11.5, color: C.muted, marginBottom: 4 }}>
        Who are they in the tree?
      </span>
      {person ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 10,
                      background: C.activeBg }}>
          <Avatar name={person.name} size={28} />
          <span style={{ flex: 1, fontSize: 14 }}>{person.name}</span>
          <button type="button" onClick={() => setPerson(null)}
                  style={{ border: 0, background: 'none', color: C.activeText, cursor: 'pointer', fontSize: 13 }}>
            Change
          </button>
        </div>
      ) : (
        <>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 34, padding: '0 10px',
                          border: `1px solid ${C.border}`, borderRadius: 9 }}>
            <Search size={15} color={C.muted} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a person"
                   style={{ border: 0, outline: 'none', flex: 1, font: 'inherit', fontSize: 13 }} />
          </label>
          {shown.map(p => (
            <button key={p.id} type="button" onClick={() => setPerson(p)} style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '6px 4px',
              border: 0, background: 'none', cursor: 'pointer', font: 'inherit', fontSize: 14, textAlign: 'left',
            }}>
              <Avatar name={p.name} size={26} />
              {p.name}
            </button>
          ))}
        </>
      )}

      {roles.length > 0 && (
        <>
          <span style={labelStyle}>Roles</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {roles.map(r => (
              <Chip key={r.id} on={picked.has(r.id)} onClick={() => setPicked(s => {
                const next = new Set(s)
                if (next.has(r.id)) next.delete(r.id); else next.add(r.id)
                return next
              })}>{r.name}</Chip>
            ))}
          </div>
        </>
      )}

      <span style={labelStyle}>What they can see</span>
      <div role="radiogroup" aria-label="What they can see" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {SEES.map(([key, label]) => (
          <Chip key={key} on={sees === key} role="radio" onClick={() => setSees(key)}>{label}</Chip>
        ))}
      </div>
    </Modal>
  )
}

// Scope at invite time; they always see themselves (photos they're in).
const SEES = [
  ['self', 'Just themselves'],
  ['immediate_family', 'Immediate family'],
  ['extended_family', 'Extended family'],
  ['everything', 'Everything'],
]

const labelStyle = { display: 'block', fontSize: 11.5, color: C.muted, margin: '14px 0 6px' }

function Chip({ on, onClick, role, children }) {
  return (
    <button type="button" role={role} aria-checked={role ? on : undefined} aria-pressed={role ? undefined : on}
            onClick={onClick}
            style={{
              height: 30, padding: '0 13px', borderRadius: 15, cursor: 'pointer', font: 'inherit',
              fontSize: 12.5, fontWeight: 500,
              border: `1px solid ${on ? C.activeText : C.border}`,
              background: on ? C.activeBg : C.bg, color: on ? C.activeText : C.text,
            }}>
      {children}
    </button>
  )
}
