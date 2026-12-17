import { useCallback } from 'react'
import { splitTurn, trimRect } from './turnPhoto'

/**
 * Everything the detail view can do to a photograph.
 *
 * Lifted out of the gallery page, which was carrying the data, the URL, the
 * selection and eight API calls, and had grown past the line limit saying so.
 * Any page that opens a photograph — albums, a person, a search result —
 * needs the same eight, and they are the same eight regardless of what put
 * the picture on screen.
 *
 * Each one writes and then leaves the local copy alone. Refetching a whole
 * month to reflect one changed date would throw away the reader's place in an
 * 8.6-million-pixel page.
 */
export function useMediaActions({ openPath, close, onVersion, onRemoved, advance }) {
  const redate = useCallback(async (item, patch) => {
    const res = await fetch(`/api/gallery/media?path=${encodeURIComponent(item.path)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    // The lightbox shows the change before this answers (app#143); only a
    // throw puts it back. These used to ignore the answer altogether.
    if (!res.ok) throw new Error(`${res.status}`)
  }, [])

  const relocate = useCallback(async (item, patch) => {
    const res = await fetch(`/api/gallery/media/location?path=${encodeURIComponent(item.path)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    // The lightbox shows the change before this answers (app#143); only a
    // throw puts it back. These used to ignore the answer altogether.
    if (!res.ok) throw new Error(`${res.status}`)
  }, [])

  // Face actions go to /face-tags (api app/routers/face_tags.py): each its
  // own permission, each recorded with an undo. `viaGuess` says this is a
  // "yes" to the recognizer's own suggestion — allowed to someone who may
  // confirm guesses but not tag freely, and checked by the api.
  const faceCall = useCallback(async (what, body) => {
    const res = await fetch(`/api/face-tags/${what}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_path: openPath, ...body }),
    })
    if (!res.ok) throw new Error(`${res.status}`)
  }, [openPath])

  const assignFace = useCallback((face, person, { viaGuess = false } = {}) => faceCall('tag', {
    face_index: face.face_index, person_id: person.id, via_guess: viaGuess,
  }), [faceCall])

  const createPerson = useCallback(async (face, name) => {
    // The trailing slash matters. FastAPI answers /people with a 307 to
    // /people/, and the redirect names the API host — which through the dev
    // proxy is a different origin, so the browser drops it and naming a new
    // person silently did nothing.
    const res = await fetch('/api/people/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    // Throws rather than returning quietly: the lightbox shows the new name
    // before this answers (app#143), and only a throw puts it back.
    if (!res.ok) throw new Error(`${res.status}`)
    const person = await res.json()
    if (person?.id) await assignFace(face, person)
  }, [assignFace])

  const unassignFace = useCallback(person => faceCall('untag', {
    face_index: person.face_index ?? null, person_id: person.id,   // null: the whole photo
  }), [faceCall])

  // "No, that isn't her." Recorded against the person rather than the face:
  // the face is still unnamed and might be somebody else, so dismissing it
  // outright would throw away a real question. The brain remembers the
  // rejection and stops offering that person for this face.
  const rejectGuess = useCallback((face, personId) => faceCall('reject', {
    face_indexes: [face.face_index], person_id: personId,
  }), [faceCall])

  // Dismiss a stranger's face — or, with bringBack, undo that.
  const dismissFace = useCallback((face, bringBack = false) => faceCall(
    bringBack ? 'undismiss' : 'dismiss', { face_indexes: [face.face_index] },
  ), [faceCall])

  // A turn is whole quarters, which lose nothing, then any tilt, which goes
  // through the crop: it redraws the picture, trims the empty corners, and
  // keeps the original. See lib/turnPhoto.js.
  const rotate = useCallback(async (item, { angle, width, height }) => {
    const { quarter, tilt } = splitTurn(angle)
    const send = async (what, params) => {
      const q = new URLSearchParams({ path: item.path, ...params })
      const res = await fetch(`/api/gallery/media/${what}?${q}`, { method: 'POST' })
      if (!res.ok) throw new Error(`${res.status}`)
      // The endpoint hands back the file's new modification time. Carrying it
      // into the URL is the whole trick: the address changes, so the browser
      // fetches rather than serving the copy it already has. Closing the
      // lightbox — the old workaround — only hid the stale image; reopening
      // served the same cached bytes.
      //
      // Turning also changes the shape, and the grid packs rows by aspect.
      const now = await res.json()
      onVersion(item.path, {
        version: now.version, width: now.width, height: now.height, aspect: now.width / now.height,
      })
      return now
    }
    let size = { width, height }
    if (quarter) size = await send('rotate', { degrees: quarter })
    if (!tilt) return
    try {
      await send('crop', trimRect(size.width, size.height, tilt))
    } catch (e) {
      e.turned = quarter   // this much is saved; the panel must not repeat it
      throw e
    }
  }, [onVersion])

  // Every crop, light change and repair undone at once, from the original
  // kept on the first of them. Comes back like a rotation: a new version for
  // the URL, and the dimensions, which a crop had changed.
  const backToOriginal = useCallback(async item => {
    const res = await fetch(
      `/api/gallery/media/original?path=${encodeURIComponent(item.path)}`,
      { method: 'POST' },
    )
    if (!res.ok) return
    const { version, width, height } = await res.json()
    onVersion(item.path, { version, width, height, aspect: width / height })
  }, [onVersion])

  const describe = useCallback(async (item, text) => {
    const res = await fetch(
      `/api/gallery/media/description?path=${encodeURIComponent(item.path)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: text }),
      },
    )
    if (!res.ok) throw new Error(`${res.status}`)
  }, [])

  const crop = useCallback(async (item, rect) => {
    const q = new URLSearchParams({
      path: item.path, x: rect.x, y: rect.y, w: rect.w, h: rect.h,
      angle: rect.angle || 0,
    })
    const res = await fetch(`/api/gallery/media/crop?${q}`, { method: 'POST' })
    if (!res.ok) return
    // Same trick as rotate: the file keeps its URL, so without a new token the
    // browser goes on showing the uncropped picture it already has.
    const { version, width, height } = await res.json()
    onVersion(item.path, { version, width, height, aspect: width / height })
  }, [onVersion])

  // Making the versions to choose from is lib/restoreApi.js; this keeps one.
  const restoreApply = useCallback(async (item, choice, contrast = 50) => {
    const q = new URLSearchParams({ path: item.path, choice, contrast })
    const res = await fetch(`/api/gallery/media/restore/apply?${q}`, { method: 'POST' })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new Error(body?.detail || `It couldn’t be saved (${res.status}).`)
    }
    const { version, width, height } = await res.json()
    onVersion(item.path, { version, width, height, aspect: width / height })
  }, [onVersion])

  // Which kept version (original, repaired, color) is the photo everywhere.
  const showVersion = useCallback(async (item, name) => {
    const q = new URLSearchParams({ path: item.path, version: name })
    const res = await fetch(`/api/gallery/media/show?${q}`, { method: 'POST' })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new Error(body?.detail || `That didn’t work (${res.status}).`)
    }
    const { version, width, height } = await res.json()
    onVersion(item.path, { version, width, height, aspect: width / height })
  }, [onVersion])

  const tone = useCallback(async (item, { shadows, midtones, highlights }) => {
    const q = new URLSearchParams({ path: item.path, shadows, midtones, highlights })
    const res = await fetch(`/api/gallery/media/tone?${q}`, { method: 'POST' })
    if (!res.ok) throw new Error(`${res.status}`)
    const { version, width, height } = await res.json()
    onVersion(item.path, { version, width, height, aspect: width / height })
  }, [onVersion])

  const remove = useCallback(async item => {
    const res = await fetch(`/api/gallery/media?path=${encodeURIComponent(item.path)}`, {
      method: 'DELETE',
    })
    if (!res.ok) return
    // Tell the page, so the tile goes with it. A deleted photograph that sits
    // in the grid until a reload invites a second delete on something that is
    // already gone.
    onRemoved?.(item.path)
    // Then carry on to the next one rather than closing. Clearing out a run
    // of near-duplicates is the main reason anybody deletes from here, and
    // being thrown back to the grid each time means finding your place again.
    // `advance` says whether it found somewhere to go; a page with no list of
    // its own does not pass one at all.
    if (!advance?.(item.path)) close()
  }, [close, onRemoved, advance])

  // Hidden is gallery clutter set aside. Returns whether it worked, so the
  // page can take the tile away when its current view leaves hidden out.
  const setHidden = useCallback(async (item, hidden) => {
    const res = await fetch('/api/gallery/media/hidden', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths: [item.path], hidden }),
    })
    return res.ok
  }, [])

  // 'original' (the real file) or 'share' (hidden details removed) — the
  // api decides what each may have; the lightbox's menu only offers those.
  const download = useCallback((item, kind = 'share') => {
    const a = document.createElement('a')
    a.href = `/api/media/download/${kind}/${item.path}`
    a.download = ''
    a.click()
  }, [])

  return {
    redate, relocate, assignFace, createPerson, dismissFace, unassignFace,
    rejectGuess,
    rotate, crop, tone, describe, remove, download, backToOriginal, setHidden,
    restoreApply, showVersion,
  }
}
