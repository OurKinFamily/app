import { useEffect, useMemo, useState } from 'react'
import {
  X, CalendarDays, MapPin, Palette, HardDrive,
  Box, Sparkles, Image as ImageIcon,
} from 'lucide-react'
import { useCan, useIsAdmin } from '../contexts/MeContext'
import { C } from './tokens'
import { DescriptionField } from './DescriptionField'
import { Row, SectionLabel } from './InfoPanelParts'
import { PeopleSection } from './PeopleSection'
import { ScrapbookPageInfo } from './ScrapbookPageInfo'
import { Readiness } from './Readiness'
import { ExposureSection } from './ExposureSection'
import { PlaceMap } from './PlaceMap'
import { DateEditor } from './DateEditor'
import { LocationEditor } from './LocationEditor'
import { bytes } from './formatBytes'
import { ConfidenceChip } from './ConfidenceChip'
import { useFacePermissions } from '../lib/useFacePermissions'
import { usePendingEdits, withPending } from '../lib/pendingEdits'
import { useMediaDetail } from '../lib/useMediaDetail'

/**
 * Everything known about one photograph.
 *
 * Laid out the way Google Photos does it — a close and a title, a description
 * you can write, the people in it, then icon-led rows whose second line carries
 * the specifics — but showing rather more, because the archive knows more:
 * three extracted colours rather than one, a nearest landmark, detected faces
 * ready to be tagged, and detected objects.
 *
 * The grid only carries a thin set of fields, so this fetches /gallery/detail
 * for the rest. Everything degrades: a row with nothing to say does not render.
 */

export function InfoPanel({
  item, wide, onClose, detail: supplied,
  onDetail, hoveredFace, onHoverFace,
  onRedate, onRelocate, onAssignFace, onCreatePerson, onDismissFace, onUnassignFace,
  onRejectGuess, onDescribe,
  naming, onNaming, revision,
}) {
  // Editing is owner-only, the same gate v1 puts on tagging people. Family can
  // read the archive; correcting the record is a different thing. Hidden
  // rather than disabled — an affordance you can never use is just noise.
  // Each edit is its own flag (owner-only before sessions, hence isAdmin as
  // the legacy answer). Faces stay owner-only until the Faces group is wired.
  const isAdmin = useIsAdmin()
  const canEditDate = useCan('CAN_EDIT_DATES', isAdmin)
  const canEditPlace = useCan('CAN_EDIT_LOCATIONS', isAdmin)
  const canEditCaption = useCan('CAN_EDIT_DESCRIPTIONS', isAdmin)
  // Camera, lens and the file's particulars (CAN_VIEW_PHOTO_INFO). The api
  // leaves them out without it; hiding the rows here keeps a fallback like
  // item.filename from filling them in anyway.
  const canInfo = useCan('CAN_VIEW_PHOTO_INFO')
  const canMap = useCan('CAN_VIEW_MAP')
  // Who is in the photo (CAN_VIEW_FACES). Hidden whole rather than shown as
  // "Nobody tagged yet", which would be untrue.
  const canFaces = useCan('CAN_VIEW_FACES')
  const faceMay = useFacePermissions()
  const [editingDate, setEditingDate] = useState(false)
  const [editingPlace, setEditingPlace] = useState(false)
  // A supplied detail skips the fetch entirely — that's how the style guide
  // pins its examples so they can't drift when the archive does.
  const fetched = useMediaDetail(supplied ? null : item?.path, item?.version, revision)
  // Edits on their way to the server show as already made (app#143).
  const pending = usePendingEdits(item?.path)
  const detail = useMemo(() => withPending(supplied || fetched, pending), [supplied, fetched, pending])

  // Hand the loaded detail up: the picture needs the bounding boxes, and this
  // is the component that fetched them.
  useEffect(() => { onDetail?.(detail) }, [detail, onDetail])

  const d = detail || {}
  const media = d.media || {}
  const cam = d.camera || {}
  const set = d.settings || {}
  const loc = d.location || {}
  const ts = d.timestamp || {}

  const when = (ts.value || item.timestamp) ? new Date(ts.value || item.timestamp) : null
  const place = [loc.city || item.city, loc.state || item.state, loc.county]
    .filter(Boolean).join(', ')

  const dims = media.width && media.height
    ? `${media.megapixels ? `${media.megapixels}MP   ` : ''}${media.width} × ${media.height}`
    : (item.width ? `${item.width} × ${item.height}` : null)

  const colours = [
    ['dominant', media.dominantColor],
    ['mean', media.meanColor],
    ['salient', media.salientColor],
  ].filter(([, c]) => c)

  return (
    <aside
      style={{
        flex: '0 0 auto',
        width: wide ? 320 : '100%',
        height: wide ? '100%' : 'auto',
        overflowY: wide ? 'auto' : 'visible',
        // Reserve the scrollbar's room up front, so it arriving later does not
        // narrow the column and rewrap the description (see index.css).
        scrollbarGutter: wide ? 'stable' : undefined,
        background: C.bg, color: C.text,
        borderLeft: wide ? `1px solid ${C.border}` : 'none',
        padding: '10px 16px 48px', boxSizing: 'border-box',
      }}
    >
      {/* No "Info" heading — the panel is self-evident; just the way to close it. */}
      {wide && (
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
          <button
            type="button" aria-label="Hide details" onClick={onClose}
            style={{
              display: 'grid', placeItems: 'center', width: 26, height: 26,
              border: 0, borderRadius: '50%', background: 'transparent',
              color: C.text, cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Writing about a photograph is half of what an archive is for, so this
          sits above the metadata rather than under it. */}
      <DescriptionField
        value={d.description ?? d.heritage?.description ?? ''}
        canEdit={canEditCaption}
        onSave={text => onDescribe?.(item, text)}
      />

      {/* A scanned page: its book, page, year, and the words on it. */}
      <ScrapbookPageInfo heritage={d.heritage} />

      {canFaces && <PeopleSection
        detail={d}
        // The detail endpoint nests it — timestamp is an object with source
        // and confidence alongside the value — while a gallery item carries a
        // plain string. Without this the ages under the faces never appeared,
        // because ageAt was being handed undefined.
        takenAt={d.timestamp?.value || d.timestamp || item?.timestamp}
        hovered={hoveredFace}
        onHover={onHoverFace}
        canEdit={faceMay.tag}
        may={faceMay}
        onAssignFace={onAssignFace}
        onCreatePerson={faceMay.addPeople ? onCreatePerson : undefined}
        onDismissFace={onDismissFace}
        onUnassignFace={onUnassignFace}
        onRejectGuess={onRejectGuess}
        naming={naming}
        onNaming={onNaming}
      />}

      {/* ── what ─────────────────────────────────────────────────────────── */}
      <SectionLabel>Details</SectionLabel>

      <Row
        icon={CalendarDays}
        primary={when && <>
          {when.toLocaleDateString(undefined, {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          })}
          <ConfidenceChip confidence={ts.confidence} source={ts.source} />
        </>}
        secondary={[
          // In the zone it was taken in, not the reader's. A holiday in 1998
          // shown in the current timezone is quietly wrong.
          when?.toLocaleTimeString(undefined, {
            hour: 'numeric', minute: '2-digit',
            timeZone: ts.timezone || undefined,
            timeZoneName: ts.timezone ? 'short' : undefined,
          }),
          // How sure the date is now sits beside it as a chip (ConfidenceChip).
        ].filter(Boolean).join('   ')}
        onEdit={canEditDate ? () => setEditingDate(true) : undefined}
      />

      {editingDate && (
        <DateEditor
          value={ts.value || item.timestamp}
          precision={ts.precision}
          onCancel={() => setEditingDate(false)}
          onSave={async patch => {
            await onRedate?.(item, patch)
            setEditingDate(false)
          }}
        />
      )}

      {/* The camera, then each setting on its own line. Run together as one
          string they read as noise; separated, they are the facts a
          photographer actually looks for. */}

      {/* Full bleed: the panel's padding would otherwise frame it like a
          photograph, which it isn't. */}
      {canMap && loc.latitude != null && (
        <div style={{ margin: '10px -16px 2px' }}>
          <PlaceMap lat={loc.latitude} lng={loc.longitude} />
        </div>
      )}

      <Row
        icon={MapPin}
        primary={place || 'No place recorded'}
        secondary={loc.latitude ? (
          <>
            {[
              `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`,
              loc.altitude_m ? `${Math.round(loc.altitude_m)}m up` : null,
              loc.postal_code,
            ].filter(Boolean).join('   ')}
            {/* Nearby named features. They qualify the place rather than being
                a fact of their own, so they sit under it and quieter — the
                nearest is often a hill nobody has heard of while the fourth is
                the lake they were actually at. */}
            {loc.landmarks?.length > 0 && (
              <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>
                {loc.landmarks.slice(0, 4).map(l => l.name).join(', ')}
              </div>
            )}
          </>
        ) : null}
        onEdit={canEditPlace ? () => setEditingPlace(true) : undefined}
      />

      {editingPlace && (
        <LocationEditor
          lat={loc.latitude}
          lng={loc.longitude}
          onCancel={() => setEditingPlace(false)}
          onSave={async patch => {
            await onRelocate?.(item, patch)
            setEditingPlace(false)
          }}
        />
      )}
      {canInfo && (
        <Row
          icon={ImageIcon}
          primary={d.filename || item.filename}
          secondary={[dims, media.format?.toUpperCase(), media.orientation]
            .filter(Boolean).join('   ')}
        />
      )}



      {/* Nothing in Google Photos does this — the archive knows the nearest
          named feature, which reads better than a coordinate ever will. */}

      {canInfo && colours.length > 0 && (
        <Row
          icon={Palette}
          primary={
            <span style={{ display: 'flex', gap: 6 }}>
              {colours.map(([label, c]) => (
                // The name and the value both live in the tooltip; a caption
                // spelling out "dominant · mean · salient" under three squares
                // was more words than the squares are worth.
                <span key={c} title={`${label} — ${c}`} style={{
                  width: 20, height: 20, borderRadius: 3, background: c,
                  border: `1px solid ${C.border}`,
                }} />
              ))}
            </span>
          }
        />
      )}

      <Row
        icon={Sparkles}
        primary={media.isLivePhoto ? 'Live Photo' : null}
        secondary={media.liveDuration ? `${media.liveDuration.toFixed(1)}s of motion` : null}
      />



      {canInfo && (
        <>
          <ExposureSection camera={cam} settings={set} />
          <Row
            icon={HardDrive}
            primary={bytes(d.file?.size)}
            secondary={d.file?.mimeType}
          />
        </>
      )}

      {d.objects?.length > 0 && (
        <Row
          icon={Box}
          primary={[...new Set(d.objects.map(o => o.label || o.name))]
            .slice(0, 8).join(', ')}
          secondary={`${d.objects.length} detected`}
        />
      )}

      {canInfo && <Readiness readiness={d.readiness} />}

    </aside>
  )
}
