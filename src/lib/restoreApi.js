/**
 * The repair, sharpen and colorize calls. Versions are made in the background beside
 * the archive; the photograph itself only changes when one is kept.
 */
const url = (item, action = '') =>
  `/api/gallery/media/restore${action}?path=${encodeURIComponent(item.path)}`

async function call(address, options) {
  const res = await fetch(address, options)
  if (!res.ok) {
    // The reason matters: "too large" and "the graphics card is busy" call
    // for different things from the reader.
    const body = await res.json().catch(() => null)
    const reason = typeof body?.detail === 'string' ? body.detail : null
    throw new Error(reason || `That didn’t work (${res.status}).`)
  }
  return res.status === 204 ? null : res.json()
}

// {damage_url, faces_url}: what was found, as see-through pictures
export const findMarks = (item, { damage, faces }) =>
  call(`${url(item, '/detect')}&damage=${damage}&faces=${faces}`, { method: 'POST' })
export const restoreStatus = item => call(url(item))
export const discardVersions = item => call(url(item), { method: 'DELETE' })
export const startRestore = (item, job) => call(url(item), {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(job),
})
