import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useMatch, useNavigate } from 'react-router-dom'
import { CheckSquare, SlidersHorizontal } from 'lucide-react'
import { TimelineGrid } from '../ui/TimelineGrid'
import { LoadingDots } from '../ui/LoadingDots'
import { MediaDetail } from '../ui/MediaDetail'
import { AlbumPicker } from '../ui/AlbumPicker'
import { SelectionBar } from '../ui/SelectionBar'
import { useFavorites } from '../lib/useFavorites'
import { useMediaActions } from '../lib/useMediaActions'
import { nextAfterRemoval } from '../lib/nextAfterRemoval'
import { isVideo, mediaUrl, thumbUrl } from '../lib/media'
import { C } from '../ui/tokens'
import { GalleryFilterPanel } from '../ui/GalleryFilterPanel'
import { FilterChips } from '../ui/FilterChips'
import { DateFilter } from '../ui/DateFilter'
import { activeCount, fromQuery, toQuery } from '../ui/galleryFilters'
import { useCan, useIsAdmin } from '../contexts/MeContext'

/**
 * The gallery. The real one — live data, live actions.
 *
 * The page owns the data and the intent; the grid owns layout and selection
 * mechanics; the detail view owns one photograph. Everything below this is
 * reusable, which is the point: an album page or a person page brings its own
 * source and reuses all of it.
 *
 * The design pages remain as they are, on frozen fixtures, so a change here
 * cannot quietly rewrite the reference.
 */

// Filters are part of the identity of a view: the counts that shape the
// timeline must be fetched with the same ones as the items, or the layout
// reserves space that never fills.
//
// Empty, deliberately. This used to be `min_confidence=high`, which hid 26,900
// photographs -- 14.7% of the archive -- because their date was recorded at
// medium or low confidence. They were in the graph and on disk the whole time
// and simply never appeared. Confidence is now something you opt into from the
// filter panel, not something the page decides for you.
const PARAMS = ''

/**
 * @param title    what the heading says.
 * @param hero     a header to show instead of the plain title (Favorites).
 * @param params   the query string every fetch carries — the identity of the
 *                 view. Favourites is this page with one more filter.
 * @param emptyMessage  shown when the filter matches nothing, which the whole
 *                 archive never does but a filtered view easily can.
 */
export function GalleryPage({
  // The main gallery has no heading (it is the home page); views on it name themselves.
  title = null,
  hero = null,
  params = PARAMS,
  emptyMessage,
  // Where this view lives, so the open photograph can have an address.
  basePath = '/',
  // This view shows only hidden photos (the Hidden page), whatever the filters say.
  onlyHidden = false,
}) {
  // The panel's state lives here because the query string built from it is
  // the identity of the view: counts, items and the scrubber all have to be
  // fetched with the same one or the grid reserves space that never fills.
  //
  // They live in the address (?state=TX&media_type=video), so a filtered
  // gallery can be linked to and survives a refresh; the address is the state.
  const navigate = useNavigate()
  const { search } = useLocation()
  const filters = useMemo(() => fromQuery(search), [search])
  const setFilters = useCallback(next => {
    const f = typeof next === 'function' ? next(filters) : next
    navigate({ search: toQuery(f) }, { replace: true })
  }, [filters, navigate])
  const [showFilters, setShowFilters] = useState(false)
  const query = useMemo(() => toQuery(filters, params), [filters, params])

  const [buckets, setBuckets] = useState(null)
  const [total, setTotal] = useState(null)

  const [selected, setSelected] = useState(() => new Set())
  const [selectionMode, setSelectionMode] = useState(false)
  // Paths waiting to be filed. One from the lightbox, or the whole selection.
  const [albumFor, setAlbumFor] = useState(null)
  // Deleted this session. The timeline keeps its months in memory, so the tile
  // is filtered out rather than the month refetched.
  const [removed, setRemoved] = useState(() => new Set())
  const [ordered, setOrdered] = useState([])

  // The open photograph lives in the URL, not in state.
  //
  // Without it there is nothing to send someone, nothing to bookmark, and the
  // back button leaves the gallery entirely rather than closing the picture in
  // front of you. The route is a child of this one, so the page stays mounted
  // underneath and keeps its scroll position and its loaded months.
  const match = useMatch(`${basePath}/photo/*`)
  const openPath = match?.params['*'] || null

  // A photograph reached by its URL will not be in the loaded set — that is
  // the whole point of a link. Rather than paging through the archive to find
  // it, stand up the little that is needed to display it; the info panel
  // fetches the rest by path anyway.
  const [patched, setPatched] = useState({})
  const loadedItem = openPath ? ordered.find(m => m.path === openPath) : null
  const open = useMemo(() => openPath
    ? {
        ...(loadedItem || {
          path: openPath,
          url: mediaUrl(openPath),
          // MediaDetail picks <video> or <img> off is_video alone. A
          // deep-linked clip has no loaded item to inherit it from, so without
          // this a .mov lands inside an <img>, which draws nothing and reports
          // nothing -- the same trap AlbumPage and SuggestionPhoto already
          // guard against.
          is_video: isVideo(openPath),
          thumbnail_url: isVideo(openPath)
            ? mediaUrl(`${openPath}.poster.jpg`)
            : thumbUrl(openPath),
          filename: openPath.split('/').pop(),
        }),
        ...patched[openPath],
      }
    : null,
  [openPath, loadedItem, patched])

  const setOpen = useCallback((item, { replace = false } = {}) => {
    // The filters ride along, so the page underneath keeps them.
    if (item?.path) navigate(`${basePath}/photo/${item.path}${search}`, { replace })
    else if (window.history.length > 1) navigate(-1)
    else navigate(basePath + search)
  }, [navigate, basePath, search])
  // path -> cache token, for files this session has edited on disk. A rotated
  // photograph keeps its URL, so without this the browser goes on showing the
  // pixels it already has.
  const [versions, setVersions] = useState(() => new Map())

  const { favs: favorites, toggle: toggleFavorite } = useFavorites()

  // Keyed on the query rather than set from inside the effect: changing a
  // filter must show the spinner on the same render that starts the fetch,
  // not one render later.
  const [loadedQuery, setLoadedQuery] = useState(null)
  const loading = loadedQuery !== query

  useEffect(() => {
    fetch(`/api/gallery/counts?bucket=month&${query}`)
      .then(r => (r.ok ? r.json() : { buckets: [] }))
      .then(counts => {
        setBuckets((counts.buckets || []).map(b => ({
          ...b,
          label: new Date(b.bucket + '-01T00:00:00')
            .toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        })))
        setTotal((counts.buckets || []).reduce((a, b) => a + (b.count || 0), 0))
      })
      .catch(() => {})
      .finally(() => setLoadedQuery(query))
  }, [query])

  const clearSelection = useCallback(() => {
    setSelected(new Set())
    setSelectionMode(false)
  }, [])

  // Rotation changes the file and its dimensions; both the open photograph and
  // its tile in the grid need to hear about it.
  const onVersion = useCallback((path, patch) => {
    setVersions(cur => new Map(cur).set(path, patch.version))
    setPatched(cur => ({ ...cur, [path]: patch }))
  }, [])

  const {
    redate, relocate, assignFace, createPerson, dismissFace, unassignFace, rejectGuess,
    rotate, crop, tone, describe, remove, download, backToOriginal, setHidden,
    restorePreview, restoreDiscard, restoreApply,
  } = useMediaActions({
    openPath,
    close: useCallback(() => setOpen(null), [setOpen]),
    onVersion,
    onRemoved: useCallback(path => setRemoved(cur => new Set(cur).add(path)), []),
    advance: useCallback(path => {
      const next = nextAfterRemoval(ordered, path, removed)
      if (next) setOpen(next, { replace: true })
      return !!next
    }, [ordered, removed, setOpen]),
  })

  // Hide (gallery clutter set aside), and take the tile away if this view
  // leaves it out — then carry on to the next photo, as delete does.
  const canHide = useCan('CAN_HIDE_PHOTOS', useIsAdmin())
  const hide = async (item, hidden) => {
    // Throws so the lightbox puts the badge back (app#143).
    if (!(await setHidden(item, hidden))) throw new Error('not saved')
    const view = onlyHidden ? 'only' : filters.hidden
    if (hidden ? view !== 'hide' : view !== 'only') return
    setRemoved(cur => new Set(cur).add(item.path))
    const next = nextAfterRemoval(ordered, item.path, removed)
    setOpen(next || null, { replace: true })
  }

  // Where the open photograph sits in what has loaded, so the arrows know
  // whether there is anywhere to go.
  const index = open ? ordered.findIndex(m => m.path === open.path) : -1
  const activeFilters = activeCount(filters)
  const step = useCallback(delta => {
    const next = ordered[index + delta]
    if (next) setOpen(next, { replace: true })
  }, [ordered, index, setOpen])

  return (
    <div>
      {hero}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: hero ? '0 0 8px' : '4px 0 8px' }}>
        {!hero && title && <h1 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>{title}</h1>}
        <DateFilter filters={filters} onChange={setFilters} />
        <FilterChips filters={filters} onChange={setFilters} />
        <div style={{ flex: 1 }} />
        {!selectionMode && selected.size === 0 && (
          <>
            <button
              type="button"
              onClick={() => setShowFilters(v => !v)}
              aria-pressed={showFilters}
              aria-label="Filters"
              title="Filters"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                height: 34, padding: activeFilters ? '0 12px' : '0 10px',
                borderRadius: 17, cursor: 'pointer', fontSize: 13,
                border: `1px solid ${showFilters || activeFilters ? C.activeText : C.border}`,
                background: showFilters || activeFilters ? C.activeBg : 'transparent',
                color: showFilters || activeFilters ? C.activeText : C.text,
              }}
            >
              <SlidersHorizontal size={15} />
              {activeFilters > 0 && activeFilters}
            </button>
            <button
              type="button"
              onClick={() => setSelectionMode(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                height: 34, padding: '0 14px', borderRadius: 17,
                border: `1px solid ${C.border}`, background: 'transparent',
                color: C.text, fontSize: 13, cursor: 'pointer',
              }}
            >
              <CheckSquare size={15} /> Select
            </button>
          </>
        )}
      </div>

      {(selectionMode || selected.size > 0) && (
        <SelectionBar
          paths={[...selected]}
          onClear={clearSelection}
          onAddToAlbum={setAlbumFor}
          onChanged={() => window.location.reload()}
          besideScrubber
        />
      )}

      {/* A drawer over the page, not a column beside it: pushing the grid
          sideways reflowed every row and lost your place in a scroll of
          180,000 photographs. It is always mounted so it can animate. */}
      <GalleryFilterPanel
        open={showFilters}
        filters={filters}
        onChange={setFilters}
        onClose={() => setShowFilters(false)}
        total={total}
      />

      {loading
        ? <LoadingDots />
        : buckets?.length === 0
        ? (
          <p style={{ color: C.muted, fontSize: 14, padding: '48px 0', textAlign: 'center' }}>
            {activeFilters > 0
              ? 'Nothing matches those filters.'
              : emptyMessage || 'Nothing here yet.'}
          </p>
        )
        : (
          <TimelineGrid
            buckets={buckets}
            params={query}
            selected={selected}
            onSelectionChange={setSelected}
            selectionMode={selectionMode}
            onRequestSelectionMode={() => setSelectionMode(true)}
            favourites={favorites}
            onToggleFavourite={toggleFavorite}
            versions={versions}
            hidden={removed}
            onOrderedChange={setOrdered}
            onOpen={setOpen}
          />
        )}

      {albumFor && (
        <AlbumPicker paths={albumFor} onClose={() => setAlbumFor(null)} />
      )}

      {open && (
        <MediaDetail
          item={open}
          onClose={() => setOpen(null)}
          favourited={favorites?.has(open.path)}
          onToggleFavourite={toggleFavorite}
          onRedate={redate}
          onRelocate={relocate}
          onAssignFace={assignFace}
          onCreatePerson={createPerson}
          onDismissFace={dismissFace}
          onUnassignFace={unassignFace}
          onRejectGuess={rejectGuess}
          onRotate={rotate}
          onBackToOriginal={backToOriginal}
          onCrop={crop}
          onTone={tone}
          onRestorePreview={restorePreview}
          onRestoreDiscard={restoreDiscard}
          onRestoreApply={restoreApply}
          onDescribe={describe}
          onDownload={download}
          onAddToAlbum={item => setAlbumFor([item.path])}
          onDelete={remove}
          onHide={canHide ? hide : undefined}
          hasPrev={index > 0}
          hasNext={index >= 0 && index < ordered.length - 1}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
      )}
    </div>
  )
}
