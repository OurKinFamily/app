import { useCallback, useEffect, useState } from 'react'
import { C } from '../ui/tokens'
import { Pill } from '../ui/admin/users/UserBits'
import { card } from '../ui/admin/users/userStyles'
import { getTrash, restoreFromTrash } from '../lib/trash'
import { dayLabel, timeLabel } from '../lib/describeChange'

/**
 * Trash — deleted photos, to bring back.
 *
 * Delete is soft: the file goes to /photos/trash and the photo's place in the
 * family graph is switched off rather than erased, so Restore brings it back
 * with its faces, albums and favorites still attached.
 */
export function TrashPage() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(() => { getTrash().then(setItems).catch(e => setError(e.message)) }, [])
  useEffect(load, [load])

  if (error) return <Wrap><p style={{ color: C.muted, fontSize: 14 }}>{error}</p></Wrap>
  if (!items) return null
  return (
    <Wrap>
      {items.length === 0
        ? <p style={{ color: C.muted, fontSize: 14 }}>The trash is empty. Deleted photos land here and can be put back.</p>
        : (
          <div style={{ ...card, overflow: 'hidden', maxWidth: 820 }}>
            {items.map((it, i) => <TrashRow key={it.path} item={it} first={!i} onDone={load} />)}
          </div>
        )}
    </Wrap>
  )
}

function Wrap({ children }) {
  return (
    <div style={{ padding: '20px 24px' }}>
      <h1 style={{ fontSize: 22, fontWeight: 400, margin: '0 0 4px' }}>Trash</h1>
      <p style={{ color: C.muted, fontSize: 13, margin: '0 0 18px' }}>
        Restoring a photo brings back its faces, albums and favorites too.
      </p>
      {children}
    </div>
  )
}

function TrashRow({ item: it, first, onDone }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const when = it.deleted_at ? new Date(it.deleted_at) : null

  async function restore() {
    setBusy(true)
    setProblem(null)
    try {
      await restoreFromTrash(it.path)
      onDone()
    } catch (e) {
      setProblem(e.message)
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
                  borderTop: first ? 0 : `1px solid ${C.border}` }}>
      <img src={it.thumbnail_url} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45 }}>
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {it.people?.length ? it.people.join(', ') : (it.is_video ? 'A video' : 'A photo')}
          {it.timestamp && <span style={{ color: C.muted }}> · {it.timestamp.slice(0, 4)}</span>}
        </div>
        <div style={{ fontSize: 12.5, color: C.muted }}>
          {when ? `Deleted ${dayLabel(when).toLowerCase()} at ${timeLabel(when)}` : 'Deleted'}
          {it.deleted_by && ` by ${it.deleted_by}`}
        </div>
        {problem && <div role="alert" style={{ fontSize: 13, color: '#b3261e', marginTop: 4 }}>{problem}</div>}
      </div>
      <Pill onClick={restore} disabled={busy}>Restore</Pill>
    </div>
  )
}
