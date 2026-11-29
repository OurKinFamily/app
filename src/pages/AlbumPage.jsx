import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMatch, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { MediaGrid } from '../ui/MediaGrid'
import { MediaDetail } from '../ui/MediaDetail'
import { NewAlbumDialog } from '../ui/NewAlbumDialog'
import { LoadingDots } from '../ui/LoadingDots'
import { AlbumHeader } from '../ui/AlbumHeader'
import { SelectionBar } from '../ui/SelectionBar'
import { AlbumPicker } from '../ui/AlbumPicker'
import { useMediaActions } from '../lib/useMediaActions'
import { nextAfterRemoval } from '../lib/nextAfterRemoval'
import { useFavorites } from '../lib/useFavorites'
import { isVideo, mediaUrl, thumbUrl } from '../lib/media'
import { C } from '../ui/tokens'
import { useAlbumPermissions } from '../lib/useAlbumPermissions'

/**
 * One album.
 *
 * Replaces the v1 page, which was written for a dark theme: on v2's white
 * ground its name and description were white text on white, so the page
 * appeared to contain nothing but two chips and a Delete button.
 *
 * The photographs are laid out by the same justified grid as the gallery, and
 * open into the same detail view at their own URL — an album is a different
 * set of photographs, not a different way of looking at one.
 */

export function AlbumPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [album, setAlbum] = useState(null)
  const may = useAlbumPermissions(album)
  const [missing, setMissing] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [selectionMode, setSelectionMode] = useState(false)
  const [editing, setEditing] = useState(false)
  const [albumFor, setAlbumFor] = useState(null)
  const [versions, setVersions] = useState(() => new Map())
  const [patched, setPatched] = useState({})
  const { favs: favorites, toggle: toggleFavorite } = useFavorites()

  const basePath = `/albums/${id}`
  const match = useMatch(`${basePath}/photo/*`)
  const openPath = match?.params['*'] || null

  const load = useCallback(() => {
    fetch(`/api/albums/${id}`)
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setAlbum)
      .catch(() => setMissing(true))
  }, [id])

  useEffect(() => { load() }, [load])

  // The album endpoint returns dimensions but no aspect and no media URL; the
  // grid packs rows by aspect and the detail view needs somewhere to fetch
  // from. Cheaper to derive both here than to widen the endpoint.
  const items = useMemo(() => (album?.items || []).map(it => ({
    ...it,
    url: mediaUrl(it.path),
    thumbnail_url: it.thumbnail_url || thumbUrl(it.path),
    aspect: it.width && it.height ? it.width / it.height : 1,
    ...patched[it.path],
  })), [album, patched])

  // The fallback is for a deep link to an item outside the loaded page. It
  // has to carry is_video too: without it the detail view renders an <img>
  // pointing at a .mov, which draws nothing and reports nothing.
  const open = openPath ? items.find(m => m.path === openPath) || {
    path: openPath,
    url: mediaUrl(openPath),
    thumbnail_url: thumbUrl(openPath),
    is_video: isVideo(openPath),
    filename: openPath.split('/').pop(),
  } : null

  const setOpen = useCallback((item, { replace = false } = {}) => {
    if (item?.path) navigate(`${basePath}/photo/${item.path}`, { replace })
    else navigate(basePath)
  }, [navigate, basePath])

  const onVersion = useCallback((path, patch) => {
    setVersions(cur => new Map(cur).set(path, patch.version))
    setPatched(cur => ({ ...cur, [path]: patch }))
  }, [])

  const actions = useMediaActions({
    openPath,
    close: useCallback(() => setOpen(null), [setOpen]),
    onVersion,
    onRemoved: useCallback(path => setAlbum(a => (a ? {
      ...a,
      items: (a.items || []).filter(i => i.path !== path),
      total: Math.max(0, (a.total ?? 0) - 1),
    } : a)), []),
    advance: useCallback(path => {
      const next = nextAfterRemoval(items, path)
      if (next) setOpen(next, { replace: true })
      return !!next
    }, [items, setOpen]),
  })

  const index = open ? items.findIndex(m => m.path === open.path) : -1
  const step = useCallback(delta => {
    const next = items[index + delta]
    if (next) setOpen(next, { replace: true })
  }, [items, index, setOpen])

  async function removeSelected() {
    // The endpoint takes one path at a time — adding is bulk, removing is not.
    // Fired together rather than in sequence: forty round trips one after the
    // other is a visible pause for something the reader thinks of as one act.
    await Promise.all([...selected].map(path =>
      fetch(`/api/albums/${id}/media?path=${encodeURIComponent(path)}`, {
        method: 'DELETE',
      })))
    setSelected(new Set())
    setSelectionMode(false)
    load()
  }

  async function setCover(path) {
    await fetch(`/api/albums/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cover_path: path }),
    })
    load()
  }

  async function setKind(kind) {
    await fetch(`/api/albums/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind }),
    })
    load()
  }

  async function removeAlbum() {
    await fetch(`/api/albums/${id}`, { method: 'DELETE' })
    navigate('/albums')
  }

  if (missing) {
    return (
      <div style={{ padding: '48px 0', textAlign: 'center', color: C.muted }}>
        <p style={{ fontSize: 14 }}>That album is not here.</p>
        <button type="button" onClick={() => navigate('/albums')} style={linkButton}>
          Back to albums
        </button>
      </div>
    )
  }

  if (!album) return <LoadingDots />

  return (
    <div>
      <button type="button" onClick={() => navigate('/albums')} style={backButton}>
        <ArrowLeft size={15} /> Albums
      </button>

      {/* Each control its own permission, honouring "albums they made". */}
      <AlbumHeader
        album={album}
        selectedCount={selected.size}
        onEdit={may.edit || may.share ? () => setEditing(true) : undefined}
        onDelete={may.remove ? removeAlbum : undefined}
        onRemoveSelected={may.addPhotos ? removeSelected : undefined}
        onClearSelection={() => { setSelected(new Set()); setSelectionMode(false) }}
        onSetCover={may.edit && selected.size === 1 ? () => setCover([...selected][0]) : null}
        onSetKind={may.edit ? setKind : undefined}
      />

      {(selectionMode || selected.size > 0) && (
        <SelectionBar
          paths={[...selected]}
          onClear={() => { setSelected(new Set()); setSelectionMode(false) }}
          onAddToAlbum={setAlbumFor}
          onChanged={load}
          compact
        />
      )}

      {items.length === 0
        ? (
          <p style={{ color: C.muted, fontSize: 14, padding: '48px 0', textAlign: 'center' }}>
            Nothing in this album yet. Open a photograph and choose “Add to
            album”, or select several in the gallery and add them at once.
          </p>
        )
        : (
          <MediaGrid
            items={items}
            selected={selected}
            onSelectionChange={setSelected}
            selectionMode={selectionMode}
            onRequestSelectionMode={() => setSelectionMode(true)}
            favourites={favorites}
            onToggleFavourite={toggleFavorite}
            onOpen={setOpen}
            versions={versions}
            showUndatedSection={false}
          />
        )}

      {albumFor && (
        <AlbumPicker paths={albumFor} onClose={() => setAlbumFor(null)} />
      )}

      {editing && (
        <NewAlbumDialog
          album={album}
          canRename={may.edit}
          canShare={may.share}
          onClose={() => setEditing(false)}
          onCreated={() => load()}
        />
      )}

      {open && (
        <MediaDetail
          item={open}
          onClose={() => setOpen(null)}
          favourited={favorites?.has(open.path)}
          onToggleFavourite={toggleFavorite}
          onRedate={actions.redate}
          onRelocate={actions.relocate}
          onAssignFace={actions.assignFace}
          onCreatePerson={actions.createPerson}
          onDismissFace={actions.dismissFace}
          onUnassignFace={actions.unassignFace}
          onRejectGuess={actions.rejectGuess}
          onRotate={actions.rotate}
          onBackToOriginal={actions.backToOriginal}
          onCrop={actions.crop}
          onTone={actions.tone}
          onRestorePreview={actions.restorePreview}
          onRestoreDiscard={actions.restoreDiscard}
          onRestoreApply={actions.restoreApply}
          onDescribe={actions.describe}
          onDownload={actions.download}
          onDelete={actions.remove}
          hasPrev={index > 0}
          hasNext={index >= 0 && index < items.length - 1}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
      )}
    </div>
  )
}

const backButton = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  border: 0, background: 'transparent', color: C.muted,
  fontSize: 13, cursor: 'pointer', padding: '4px 0', margin: '4px 0 0',
}

const linkButton = {
  border: 0, background: 'transparent', color: C.activeText,
  fontSize: 13, cursor: 'pointer', marginTop: 8,
}
