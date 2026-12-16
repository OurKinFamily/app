import { useRef, useState } from 'react'
import { describeMedia, bust } from './mediaTileProps'
import { InfoPanel } from './MediaInfoPanel'
import { Edges } from './DetailControls'
import { FaceBoxes } from './FaceBoxes'
import { C } from './tokens'
import { CropOverlay } from './CropOverlay'
import { RestoreFlow } from './RestoreFlow'
import { HiddenBadge, OriginalToggle } from './OriginalToggle'
import { usePhotoVersions } from '../lib/usePhotoVersions'
import { VersionSwitch } from './VersionSwitch'
import { ToneEditor } from './ToneEditor'
import { RotateEditor } from './RotateEditor'
import { fitScale } from '../lib/turnPhoto'
import { useEditFlow } from '../lib/useEditFlow'
import { applyCrop } from '../lib/applyCrop'
import { useRestoreFlow } from '../lib/useRestoreFlow'
import { facesFrom } from '../lib/facesFrom'
import { useCan } from '../contexts/MeContext'
import { usePictureEdits } from '../lib/usePictureEdits'
import { useLightboxKeys } from '../lib/useLightboxKeys'
import { useScrollLock } from '../lib/useScrollLock'
import { DetailToolbar } from './DetailToolbar'
import { useElementRect } from '../lib/useElementRect'
import { useIsWide } from '../lib/useIsWide'
import { useVideoCaptions } from '../lib/useVideoCaptions'
import { DetailVideo } from './DetailVideo'
import { useOptimisticEdits } from '../lib/useOptimisticEdits'

/**
 * One photograph, full size. Placeholder — the photo, a way out, nothing else.
 *
 * Presentational, like everything else here: it takes an item and reports
 * intent. The overlay is a plain fixed div rather than anything clever, so a
 * route can render this same component later without changing it.
 */
// The whole picture. Starting inset looked easier to grab and was wrong: it
// throws away the edges before you have decided anything, and most crops are a
// trim from one side. Pulling in from full frame is the actual gesture.
const DEFAULT_BOX = { x1: 0, y1: 0, x2: 1, y2: 1 }

export function MediaDetail({
  item,
  onClose,
  // Every action is optional: a button appears only when something can handle
  // it. An album view has no business offering "set as cover", and a search
  // result probably should not offer delete.
  favourited = false,
  onToggleFavourite,
  onRotate, onCrop, onTone, onBackToOriginal,
  onRestoreApply, onShowVersion,
  onDownload, onDelete, onHide,
  onAddToAlbum,
  onShowInfo,
  detail,                  // supplied by the style guide; otherwise fetched
  onRedate,
  onRelocate,
  onDescribe,
  // Anything that changes who is in the photograph. Bumped revision after.
  onAssignFace, onCreatePerson, onDismissFace, onUnassignFace, onRejectGuess,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}) {
  const wide = useIsWide()
  const may = usePictureEdits()   // which picture tools, by flag (and writable)
  const canFaces = useCan('CAN_VIEW_FACES')   // the boxes say who is where
  // Open by default: in a family archive the facts are half the point, and
  // hiding them behind a button means they are rarely looked at.
  const [showInfo, setShowInfo] = useState(true)
  // Shared between the picture and the panel: hovering a face in one
  // highlights it in the other. Lives here because it is the only thing both
  // sides can see.
  const [hoveredFace, setHoveredFace] = useState(null)
  // Which face is being named. Lives here because it can be started from the
  // photograph or from the panel, and only one of them can be open at a time.
  const [namingFace, setNamingFace] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [detailData, setDetailData] = useState(null)
  const captions = useVideoCaptions({ path: item?.path, isVideo: item?.is_video, detail: detail ?? detailData })
  const imgRef = useRef(null)
  // Crop lives in the detail view because it needs the photograph at a size
  // worth drawing on. Fractions of the displayed image, converted to pixels
  // only when sent.
  const [crop, setCrop] = useState(false)
  const [box, setBox] = useState(DEFAULT_BOX)
  const [cropping, setCropping] = useState(false)
  const [angle, setAngle] = useState(0)
  // Bumped after anything that changes who is in the photograph. Naming a
  // face does not change the file, so there is no version to key on — without
  // this the panel showed the face as unidentified until a reload.
  const [revision, setRevision] = useState(0)
  // Anything that changes what the info panel shows — who is in it, when,
  // where, what it says — refetches the detail afterwards. Date, place and
  // caption didn't, so an edit looked unsaved until the page was reloaded.
  const afterChange = fn => fn && (async (...args) => {
    await fn(...args)
    setRevision(r => r + 1)
  })
  const cropRect = useElementRect(imgRef, crop ? `${angle}` : null)
  // Only a restored photograph has one. Clicking it swaps the picture back to
  // what came off the scanner — the restoration is a machine's work, and this
  // is the only place that says so.
  const [showOriginal, setShowOriginal] = useState(false)
  const tone = useEditFlow(afterChange(onTone), item)
  const turn = useEditFlow(afterChange(onRotate), item)
  const originalUrl = detailData?.original_url
  // Once there are repaired or color versions, they take the toggle's place.
  const kept = usePhotoVersions(item, detailData)

  const restore = useRestoreFlow({
    item, onRestoreApply,
    year: String(detailData?.timestamp?.value ?? detailData?.timestamp ?? '').slice(0, 4),
    onDone: () => { kept.reset(); setRevision(r => r + 1) },
  })

  const faces = facesFrom(detailData)
  const shown = useOptimisticEdits(item?.path, detailData, {
    onAssignFace, onCreatePerson, onUnassignFace, onDismissFace, onRejectGuess,
    onDescribe, onRedate, onRelocate, onHide,
  })
  // Not while versions are being chosen or the photo is being turned: an arrow
  // would change the photograph underneath, and Escape would close the lot.
  useLightboxKeys(restore.step || turn.open_ ? {} : { onClose, onPrev, onNext, hasPrev, hasNext })

  useScrollLock()

  if (!item) return null

  // The actions that rewrite the file, plus delete, which moves it. Withheld
  // rather than disabled where the archive cannot be written to: the deployed
  // containers mount /photos read-only, and a greyed-out row of controls
  // invites the question "why" whose answer is a mount flag nobody should have
  // to know about. Favouriting, albums, dates and descriptions all live in the
  // graph, so they stay.
  const edits = {
    rotate: may.rotate ? onRotate && turn.open : undefined,
    startCrop: may.crop ? () => { setCrop(true); setBox(DEFAULT_BOX); setAngle(0) } : undefined,
    restore: may.repair ? onRestoreApply && restore.open : undefined,
    fill: may.repair ? onRestoreApply && restore.openFill : undefined,
    tone: may.tone ? onTone && tone.open : undefined,
    crop: may.crop ? afterChange(onCrop) : undefined,
    remove: may.remove ? onDelete : undefined,
    original: may.original ? onBackToOriginal : undefined,
  }

  return (
    <div
      style={{
        // Above page content and anything Leaflet puts on a map (its controls
        // sit at 1000), below the dialogs this very component opens —
        // AlbumPicker at 1300, ToneEditor and RestoreFlow at 1400. It was
        // 100 for a long time, which only worked because nothing else was on
        // screen when a lightbox opened; on the map it lost to the tiles.
        position: 'fixed', inset: 0, zIndex: 1100,
        background: C.bg, color: C.text,
        // Wide: photograph and facts side by side. Narrow: the photograph
        // fills the screen and the facts are below it, reached by scrolling —
        // there is no room for a column, and a drawer would hide them.
        display: 'flex',
        flexDirection: wide ? 'row' : 'column',
        // dvh, not vh: on mobile browsers vh includes the retracting toolbar,
        // so the bottom of the picture would sit under it.
        width: '100vw', height: '100dvh',
        overflowY: wide ? 'hidden' : 'auto',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          flex: wide ? 1 : '0 0 auto',
          minWidth: 0, minHeight: 0,
          width: wide ? undefined : '100%',
          height: wide ? '100%' : '100dvh',
          display: 'grid', placeItems: 'center',
          // Dark only behind the photograph, so a bright picture has something
          // to sit against without the whole overlay going black.
          background: '#111',
          padding: 16, boxSizing: 'border-box',
        }}
      >
        {/* Chrome floats over the photograph rather than boxing it in, so the
            picture is never letterboxed by furniture. Same scrim idea as the
            tile's overlay bands. */}
        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2,
            display: 'flex', alignItems: 'center', gap: 2,
            padding: 8, boxSizing: 'border-box',
            background: 'linear-gradient(to bottom, rgba(0,0,0,.55), transparent)',
          }}
        >
          <DetailToolbar
            item={item}
            wide={wide}
            favourited={favourited}
            showInfo={showInfo}
            confirmDelete={confirmDelete}
            onClose={onClose}
            onToggleFavourite={onToggleFavourite}
            onAddToAlbum={onAddToAlbum}
            onRotate={edits.rotate}
            onStartCrop={edits.startCrop}
            onRestore={edits.restore} onFill={edits.fill}
            repair={detailData?.repair} hidden={detailData?.hidden} onHide={shown.onHide}
            onTone={edits.tone}
            onCrop={edits.crop}
            onDownload={onDownload}
            onDelete={edits.remove}
            onConfirmDelete={setConfirmDelete}
            onToggleInfo={() => { setShowInfo(v => !v); onShowInfo?.(item) }}
          />
        </div>
      {/* Big edge targets rather than small buttons: moving through a
          hundred photographs should not require aiming. */}
      <Edges
        hasPrev={hasPrev} hasNext={hasNext}
        onPrev={onPrev} onNext={onNext}
      />

      {item.is_video || item.is_audio ? (
        <DetailVideo
          audio={item.is_audio} subtitleUrl={item.subtitle_url}
          src={bust(item.url, item.version)}
          poster={bust(item.thumbnail_url, item.version)}
          captions={captions}
        />
      ) : (
        <img
          ref={imgRef}
          src={kept.url || (showOriginal && originalUrl) || bust(item.url, item.version)}
          alt={describeMedia(item)}
          style={{
            maxWidth: '100%', maxHeight: '100%',
            minHeight: 0, minWidth: 0,
            objectFit: 'contain',
            // Straightening turns the picture and leaves the crop box upright.
            // Shrunk to fit while turned, so the corners stay on screen.
            transform: angle ? `rotate(${angle}deg) scale(${fitScale(angle)})` : undefined,
            transition: 'none',
          }}
        />
      )}

      <RestoreFlow flow={restore} before={bust(item.url, item.version)} />

      {turn.open_ && (
        <RotateEditor
          src={bust(item.url, item.version)} size={{ width: item.width, height: item.height }}
          canTilt={may.crop} busy={turn.busy} onCancel={turn.close} onApply={turn.apply}
        />
      )}

      {tone.open_ && (
        <ToneEditor src={bust(item.url, item.version)} busy={tone.busy} onCancel={tone.close} onApply={tone.apply} />
      )}

      {crop && cropRect && (
        <CropOverlay
          box={box}
          imageRect={cropRect}
          onChange={setBox}
          busy={cropping}
          onCancel={() => setCrop(false)}
          angle={angle}
          onAngle={setAngle}
          imageSize={{ w: item.width || 0, h: item.height || 0 }}
          onApply={() => applyCrop({ item, box, angle, imgRef, onCrop, setCropping, setCrop, setAngle })}
        />
      )}

        {/* Over the photograph, inside the same box, so the coordinates line
            up without any extra offset maths. */}
        {!crop && detailData?.hidden && <HiddenBadge />}
        {kept.versions && !crop && <VersionSwitch
          key={item.path}
          versions={kept.versions} viewing={kept.viewing} onView={kept.view}
          onUse={may.repair && onShowVersion ? afterChange(async name => {
            await onShowVersion(item, name); kept.reset()
          }) : undefined}
        />}
        {originalUrl && !kept.versions && !crop && <OriginalToggle
          showing={showOriginal}
          onToggle={() => setShowOriginal(v => !v)}
          onUseOriginal={edits.original && afterChange(async () => {
            await edits.original(item); setShowOriginal(false)
          })}
        />}

        {/* Not over the original: the boxes belong to the edited picture. */}
        {!crop && canFaces && !showOriginal && !kept.url && <FaceBoxes
          imgRef={imgRef}
          faces={faces}
          hovered={hoveredFace}
          onHover={setHoveredFace}
          onPick={f => {
            // Only unnamed faces open the namer; clicking a named one should
            // not offer to rename somebody by accident.
            if (f.name) return
            // The panel is where the namer appears, so make sure it is open —
            // otherwise the click does nothing visible on a narrow window.
            setShowInfo(true)
            setNamingFace(f)
          }}
        />}
      </div>

      {(showInfo || !wide) && (
        <InfoPanel
          item={item}
          wide={wide}
          detail={detail}
          onDetail={setDetailData}
          hoveredFace={hoveredFace}
          onHoverFace={setHoveredFace}
          // Every edit here shows at once and saves behind —
          // lib/useOptimisticEdits. onHide is the toolbar's, not the panel's.
          {...shown}
          revision={revision}
          naming={namingFace}
          onNaming={setNamingFace}
          onClose={() => setShowInfo(false)}
        />
      )}
    </div>
  )
}


/** True on a screen wide enough for a side panel. */
