/**
 * The change log: what was changed, by whom, and undoing it.
 * api: app/routers/changes.py. Undo refuses (409) when the thing has changed
 * again since; the error carries who changed it, for saying so.
 */
const BASE = '/api/changes'

async function call(url, init) {
  const res = await fetch(url, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const d = data.detail
    const err = new Error(typeof d === 'string' ? d : d?.message || 'That didn’t work. Try again.')
    err.status = res.status
    err.newer = d?.newer || null
    throw err
  }
  return data
}

/** Everything one account changed, newest first. */
export const changesBy = userId => call(`${BASE}?by_user=${encodeURIComponent(userId)}`).then(d => d.changes)

/** One photo's history, newest first. */
export const changesTo = path => call(`${BASE}?photo=${encodeURIComponent(path)}`).then(d => d.changes)

/** Put one change back. */
export const undoChange = id => call(`${BASE}/${id}/undo`, { method: 'POST' })

/** Put a whole bulk edit back; returns { undone, skipped }. */
export const undoBatch = batchId => call(`${BASE}/batch/${batchId}/undo`, { method: 'POST' })
