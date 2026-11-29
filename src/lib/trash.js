/** Deleted photos (soft-deleted: kept whole, files in /photos/trash). */
async function call(url, init) {
  const res = await fetch(url, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.')
  return data
}

/** Newest first: path, deleted_at, deleted_by, people, thumbnail_url… */
export const getTrash = () => call('/api/gallery/trash').then(d => d.items)

/** Files back, labels back; faces, albums and favorites never left. */
export const restoreFromTrash = path =>
  call(`/api/gallery/trash/restore?path=${encodeURIComponent(path)}`, { method: 'POST' })
