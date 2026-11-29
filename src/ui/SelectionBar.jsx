import { useState } from 'react'
import { Album, Calendar, Download, Heart, HeartOff, MapPin, Trash2, X } from 'lucide-react'
import { DateEditor } from './DateEditor'
import { LocationEditor } from './LocationEditor'
import { DownloadMenu } from './DownloadMenu'
import { useDownloadKinds } from '../lib/useDownloadKinds'
import { useCan, useIsAdmin } from '../contexts/MeContext'
import { ConfirmPopover } from './ConfirmPopover'
import { useBulkActions } from '../lib/useBulkActions'
import { C } from './tokens'

/**
 * What you can do to the photographs you have picked.
 *
 * One bar for every view that has a selection — the gallery, an album, a
 * person — because "select some things, then act on them" should not mean
 * something different depending on which page you are standing on.
 *
 * Deleting asks first. The others do not: favouriting forty photographs is
 * undone by unfavouriting them, and a redate can be redated. Only the trash
 * needs a moment's thought, and it says how many.
 */
export function SelectionBar({ paths, onClear, onAddToAlbum, onChanged, compact, besideScrubber }) {
  const [dating, setDating] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [pickingKind, setPickingKind] = useState(false)
  const kinds = useDownloadKinds()
  const [confirming, setConfirming] = useState(false)
  const { busy, favourite, unfavourite, redate, relocate, remove, download } = useBulkActions({
    paths,
    onDone: ({ name }) => {
      setDating(false)
      setPlacing(false)
      setConfirming(false)
      onChanged?.(name)
    },
  })
  // Each edit is its own flag; many-at-once needs CAN_EDIT_IN_BULK too.
  // Before sessions, all the owner's (isAdmin as the legacy answer).
  const isAdmin = useIsAdmin()
  const bulk = useCan('CAN_EDIT_IN_BULK', isAdmin)
  const canDate = useCan('CAN_EDIT_DATES', isAdmin) && bulk
  const canPlace = useCan('CAN_EDIT_LOCATIONS', isAdmin) && bulk
  const canDelete = useCan('CAN_DELETE_PHOTOS', isAdmin)
  const canAddToAlbums = useCan('CAN_ADD_TO_ALBUMS')

  const n = paths.length

  return (
    <div style={{
      // Sticky under the app header: a selection made at the bottom of a
      // month is acted on from wherever the reader has scrolled to, and a bar
      // that scrolls away means finding it again before you can use it.
      position: 'sticky', top: 64, zIndex: 6,
      display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
      margin: compact ? '0 -6px 8px' : '0 -6px',
      padding: 6,
      // The gallery's year scrubber is pinned to the window's right edge,
      // above the page; without room the last button (delete) sat under it.
      paddingRight: besideScrubber ? 84 : 6,
      borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`,
      background: C.bg,
    }}>
      <button
        type="button"
        onClick={onClear}
        aria-label="Leave selection mode"
        style={{
          display: 'grid', placeItems: 'center', width: 30, height: 30,
          border: 0, borderRadius: '50%', background: 'transparent',
          color: C.muted, cursor: 'pointer',
        }}
      >
        <X size={17} />
      </button>

      <strong style={{ fontWeight: 500, fontSize: 13.5 }}>
        {n > 0 ? `${n.toLocaleString()} selected` : 'Select photos'}
      </strong>

      <div style={{ flex: 1 }} />

      {n > 0 && (
        <>
          {busy && (
            <span style={{ fontSize: 12.5, color: C.muted }}>
              {LABELS[busy] || 'Working'}…
            </span>
          )}

          <Act icon={Heart} label="Favourite" onClick={favourite} disabled={!!busy} />
          <Act icon={HeartOff} label="Remove favourite" onClick={unfavourite} disabled={!!busy} />

          {kinds.length > 0 && <span style={{ position: 'relative' }}>
            <Act icon={Download} label={kinds.length === 1 ? kinds[0].label : 'Download'} disabled={!!busy}
                 onClick={() => (kinds.length === 1 ? download(kinds[0].kind) : setPickingKind(v => !v))} />
            {pickingKind && <DownloadMenu kinds={kinds} onPick={download} onClose={() => setPickingKind(false)} />}
          </span>}

          {onAddToAlbum && canAddToAlbums && (
            <Act icon={Album} label="Add to album" onClick={() => onAddToAlbum(paths)} disabled={!!busy} />
          )}

          {canDate && <span style={{ position: 'relative' }}>
            <Act icon={Calendar} label="Set the date" onClick={() => setDating(v => !v)} disabled={!!busy} />
            {dating && (
              <div style={popover}>
                <p style={{ fontSize: 12, color: C.muted, margin: '0 0 8px' }}>
                  Give all {n.toLocaleString()} the same date.
                </p>
                <DateEditor
                  value={null}
                  precision="day"
                  onSave={redate}
                  onCancel={() => setDating(false)}
                />
              </div>
            )}
          </span>}

          {canPlace && <span style={{ position: 'relative' }}>
            <Act icon={MapPin} label="Set the place" onClick={() => setPlacing(v => !v)} disabled={!!busy} />
            {placing && (
              <div style={{ ...popover, width: 320 }}>
                <p style={{ fontSize: 12, color: C.muted, margin: '0 0 8px' }}>
                  Give all {n.toLocaleString()} the same place.
                </p>
                <LocationEditor lat={null} lng={null} onSave={relocate} onCancel={() => setPlacing(false)} />
              </div>
            )}
          </span>}

          {canDelete && <span style={{ position: 'relative' }}>
            <Act icon={Trash2} label="Move to trash" onClick={() => setConfirming(true)} disabled={!!busy} danger />
            {confirming && (
              <ConfirmPopover
                align="right"
                message={`Move ${n.toLocaleString()} ${n === 1 ? 'photo' : 'photos'} to the trash?`}
                detail="They go to the Trash (Admin → Trash), and Restore brings them back with their faces, albums and favorites."
                confirmLabel={`Yes, move ${n === 1 ? 'it' : 'them'}`}
                onCancel={() => setConfirming(false)}
                onConfirm={remove}
              />
            )}
          </span>}
        </>
      )}
    </div>
  )
}

const LABELS = {
  download: 'Zipping',
  favourite: 'Favouriting',
  unfavourite: 'Removing',
  redate: 'Dating',
  relocate: 'Placing',
  delete: 'Deleting',
}

function Act({ icon: Icon, label, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      style={{
        display: 'grid', placeItems: 'center', width: 32, height: 32,
        border: 0, borderRadius: '50%', background: 'transparent',
        color: danger ? '#c5221f' : C.muted,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Icon size={17} />
    </button>
  )
}

const popover = {
  position: 'absolute', top: 38, right: 0, zIndex: 40,
  width: 260, padding: 12, borderRadius: 12,
  background: C.bg, border: `1px solid ${C.border}`,
  boxShadow: '0 8px 30px rgba(0,0,0,.18)',
}
