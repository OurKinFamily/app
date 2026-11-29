import { useOutletContext } from 'react-router-dom'
import { C } from '../ui/tokens'
import { card } from '../ui/admin/users/userStyles'

/**
 * NOT WIRED YET — edits aren't recorded anywhere a page can read them.
 *
 * TODO(auth): needs the change log (Core Rule 2: every change keeps its old and
 * new value, undo = a new change). When it exists, bring back the designed list
 * — plain-English sentences, a thumbnail linking to what changed, Undo / Undo all
 * N — from this file's git history (it used ui/admin/users/editsFixtures.js).
 */
export function UserEdits() {
  const { user } = useOutletContext()
  return (
    <div style={{ ...card, padding: 20, maxWidth: 720 }}>
      <h2 style={{ fontSize: 15, fontWeight: 500, margin: '0 0 8px' }}>Nothing recorded yet</h2>
      <p style={{ margin: 0, fontSize: 14, color: C.muted }}>
        Every change {user.name.split(' ')[0]} makes will be listed here, in plain words, each with an
        undo. Edit history isn't being recorded yet — it comes with the change log.
      </p>
    </div>
  )
}
