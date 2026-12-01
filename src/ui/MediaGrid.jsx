import { useEffect, useLayoutEffect, useRef, useState, useMemo, useCallback } from 'react'
import { computeRows } from '../lib/justifiedRows'
import { GridTile } from './GridTile'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { C } from './tokens'
import { GroupHeader } from './GroupHeader'
import { topPlaces } from './topPlaces'
import { GAP, rowHeightFor } from './gridLayout'

/**
 * The justified photo grid.
 *
 * Presentational: it takes items and reports intent. It never fetches, and it
 * never owns the selection — an album, a person's photos and a search result
 * all have different sources, and selection almost always drives something
 * outside the grid (a count in the header, a delete action).
 *
 * Layout comes from `computeRows` in src/lib, which v1 already uses and which
 * is covered by the test gate: pack by aspect ratio, then scale each row so it
 * fills the width exactly. The last row of a group keeps its natural height
 * rather than stretching — two photos blown across 1400px look absurd.
 *
 * NOT yet virtualised. Every loaded row is in the DOM, which is fine for a few
 * hundred and fatal for 150,000. Virtualisation needs a counts endpoint to
 * estimate total height before the photos exist; until then this pages.
 */


// mpp records video dimensions as 0x0, so the API sends none and computeRows
// falls back to its 4:3 default — wrong for nearly all phone video. 16:9 is the
// better guess until the dimensions are real (see the video-metadata issue).
const VIDEO_ASPECT = 16 / 9

const MONTH_FMT = { month: 'long', year: 'numeric' }
const DAY_FMT = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }

/**
 * Current month by day, everything older by month.
 *
 * A day in 2009 often holds one photo, so day-grouping the whole archive would
 * be mostly headers. The current month is where you shoot a lot per day and
 * where the distinction earns its keep.
 */
function groupItems(items, now = new Date()) {
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const undated = []
  const buckets = new Map()

  for (const it of items) {
    // A date that isn't text can't be grouped — it once arrived as a Neo4j
    // object and crashed the page. Treat it as undated rather than fall over.
    if (!it.timestamp || typeof it.timestamp !== 'string') { undated.push(it); continue }
    const ym = it.timestamp.slice(0, 7)
    const key = ym === thisMonth ? it.timestamp.slice(0, 10) : ym
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(it)
  }

  const groups = [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))     // newest first
    .map(([key, groupItems_]) => ({
      key,
      label: key.length === 10
        ? new Date(key + 'T00:00:00').toLocaleDateString(undefined, DAY_FMT)
        : new Date(key + '-01T00:00:00').toLocaleDateString(undefined, MONTH_FMT),
      items: groupItems_,
    }))

  return { undated, groups }
}


export function MediaGrid({
  items = [],
  undatedItems = [],
  selected,                    // Set of paths; the page owns it
  onSelectionChange,
  selectionMode = false,
  onRequestSelectionMode,
  showUndatedSection = true,
  // Supplied by a parent rendering several grids: measuring per-instance means
  // each one renders empty on its first pass and then springs to full height,
  // which throws the page around when months are added above the viewport.
  width: widthProp,
  favourites,
  onToggleFavourite,
  onOpen,
  // An album page: which tile is the cover, and how to make another one it.
  coverPath,
  onSetCover,
  onRemove,
  // path -> cache token, for files edited since the page loaded. Nearly always
  // empty; a lookup miss is the normal case.
  versions,
}) {
  const ref = useRef(null)
  const [measured, setMeasured] = useState(0)
  const [showUndated, setShowUndated] = useState(false)
  // Where the last plain selection happened, so shift-click knows what a range
  // means. Only the grid can answer that — it owns the order.
  const anchorRef = useRef(null)
  // selectRange is defined below; the handlers above reach it through this so
  // their identity never changes.
  const selectRangeRef = useRef(() => {})

  useLayoutEffect(() => {
    if (!ref.current) return
    if (widthProp) return          // the parent is measuring for us
    // Belt as well as braces: ignore hairline changes, so a stray sub-pixel
    // reflow cannot start the measure/re-pack/measure cycle that
    // `scrollbar-gutter: stable` is there to prevent.
    const ro = new ResizeObserver(e => {
      const next = Math.floor(e[0].contentRect.width)
      setMeasured(cur => (Math.abs(next - cur) > 1 ? next : cur))
    })
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [widthProp])

  const width = widthProp || measured
  const rowHeight = rowHeightFor(width)
  const withAspect = useMemo(
    () => items.map(it =>
      (!it.width || !it.height) && it.is_video
        ? { ...it, width: VIDEO_ASPECT * 1000, height: 1000 }
        : it),
    [items],
  )
  const { groups } = useMemo(() => groupItems(withAspect), [withAspect])

  const isSelected = useCallback(p => !!selected?.has(p), [selected])

  // Flat order of everything on screen. Shift-click ranges are defined against
  // this, not against the raw items array — the user means "everything between
  // these two as I see them", which includes crossing group boundaries.
  const ordered = useMemo(
    () => groups.flatMap(g => g.items.map(i => i.path)),
    [groups],
  )

  const toggle = useCallback((path, next) => {
    if (!onSelectionChange) return
    const set = new Set(selected || [])
    if (next ?? !set.has(path)) set.add(path)
    else set.delete(path)
    anchorRef.current = path
    onSelectionChange(set)
  }, [selected, onSelectionChange])

  /** Select or clear a whole group in one go. */
  const toggleGroup = useCallback(groupItems_ => {
    if (!onSelectionChange) return
    const set = new Set(selected || [])
    const all = groupItems_.every(i => set.has(i.path))
    for (const i of groupItems_) {
      if (all) set.delete(i.path)
      else set.add(i.path)
    }
    onSelectionChange(set)
  }, [selected, onSelectionChange])

  const handleToggleSelect = useCallback((path, next, e) => {
    if (e?.shiftKey) selectRangeRef.current(path)
    else toggle(path, next)
  }, [toggle])

  const handleOpen = useCallback((item, e) => {
    if (e?.shiftKey) { selectRangeRef.current(item.path); return }
    // An ordinary click drops an anchor as well as opening, so "click one,
    // shift-click another" behaves the way people expect.
    anchorRef.current = item.path
    onOpen?.(item)
  }, [onOpen])

  const handleFavourite = useCallback(item => onToggleFavourite?.(item), [onToggleFavourite])

  const selectRange = useCallback(path => {
    if (!onSelectionChange) return
    const anchor = anchorRef.current
    // Nothing to range from yet — treat it as an ordinary click.
    if (!anchor || anchor === path) return toggle(path)
    const a = ordered.indexOf(anchor)
    const b = ordered.indexOf(path)
    if (a === -1 || b === -1) return toggle(path)
    const set = new Set(selected || [])
    for (const p of ordered.slice(Math.min(a, b), Math.max(a, b) + 1)) set.add(p)
    // The anchor deliberately stays put, so a second shift-click grows or
    // shrinks the same range rather than starting a new one.
    onSelectionChange(set)
  }, [ordered, selected, onSelectionChange, toggle])

  // Only the first couple of rows should load eagerly; the rest are lazy. A
  // lazy first screen puts a round trip after layout and delays the largest
  // contentful paint on every load.
  let rowsRendered = 0

  const renderRow = (row, groupKey, i) => {
    rowsRendered += 1
    const priority = rowsRendered <= 2
    return (
      <div key={`${groupKey}-${i}`} style={{ display: 'flex', gap: GAP, marginBottom: GAP }}>
        {row.items.map(item => (
          <GridTile
            key={item.path}
            item={item}
            width={row.height * item.aspect}
            height={row.height}
            priority={priority}
            // This session's edits win; the API supplies the token for
            // anything edited before the page loaded.
            version={versions?.get(item.path) ?? item.version}
            selected={isSelected(item.path)}
            favourited={!!favourites?.has(item.path)}
            selectionMode={selectionMode}
            onOpen={handleOpen}
            onToggleSelect={handleToggleSelect}
            onToggleFavourite={onToggleFavourite ? handleFavourite : undefined}
            onLongPress={onRequestSelectionMode}
            isCover={!!coverPath && coverPath === item.path}
            onSetCover={onSetCover}
            onRemove={onRemove}
          />
        ))}
      </div>
    )
  }

  // Assigned in an effect, not during render: writing a ref while rendering is
  // exactly the kind of side effect that misbehaves under concurrent rendering.
  useEffect(() => { selectRangeRef.current = selectRange }, [selectRange])

  // `x` selects the focused tile — Gmail and GitHub both use it, and `s` is
  // left free for starring. Selection is the one action repeated across
  // hundreds of photos, so it should cost one key, not three.
  const onKeyDown = useCallback(e => {
    if (e.key !== 'x' || e.metaKey || e.ctrlKey || e.altKey) return
    // Never steal a keystroke from a text field, or typing "taxi" in search
    // would start selecting photos.
    const t = e.target
    if (t.matches?.('input, textarea, select, [contenteditable]')) return
    const wrapper = t.closest?.('[data-media-path]')
    if (!wrapper) return
    e.preventDefault()
    toggle(wrapper.getAttribute('data-media-path'))
  }, [toggle])

  return (
    <div
      ref={ref}
      // A hook for the end-to-end tests. They are the only check that the
      // grid actually renders photographs against a live archive, and
      // anchoring them to styling would break the test every time the design
      // moves — which is the whole business of this app.
      data-testid="gallery"
      onKeyDown={onKeyDown}
      // Shift-click otherwise drags a browser text selection across the grid,
      // which highlights everything blue and gets in the way of the range.
      onMouseDown={e => { if (e.shiftKey) e.preventDefault() }}
      style={{ userSelect: 'none' }}
    >
      {/* Undated first, collapsed. They have no honest place in a timeline —
          a photo with no date sitting between 2019 and 2020 is a lie about
          when it happened — but hiding them entirely means they never get
          fixed. A collapsed row costs nothing and acts as a to-do. */}
      {/* Fully collapsed to a heading. Undated media is a to-do list, not
          part of the timeline — worth being reminded of every visit, not worth
          a row of photographs above everything you actually came to look at. */}
      {showUndatedSection && undatedItems.length > 0 && (
        <section>
          <button
            type="button"
            onClick={() => setShowUndated(v => !v)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              width: '100%', textAlign: 'left',
              border: 0, background: 'transparent', cursor: 'pointer',
              padding: '14px 0 8px', fontSize: 14, fontWeight: 500, color: C.text,
            }}
          >
            {showUndated ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            Undated
            <span style={{ fontSize: 12, color: C.muted, fontWeight: 400 }}>
              {undatedItems.length}
            </span>
          </button>

          {showUndated && width > 0 && computeRows(
            undatedItems, width, { rowHeight, gap: GAP },
          ).map((r, i) => renderRow(r, 'undated', i))}
        </section>
      )}

      {width > 0 && groups.map(g => (
        <section key={g.key}>
          <GroupHeader
            count={g.items.length}
            places={topPlaces(g.items)}
            allSelected={g.items.every(i => isSelected(i.path))}
            onToggleAll={onSelectionChange ? () => toggleGroup(g.items) : undefined}
          >
            {g.label}
          </GroupHeader>
          {computeRows(g.items, width, { rowHeight, gap: GAP })
            .map((row, i) => renderRow(row, g.key, i))}
        </section>
      ))}
    </div>
  )
}
