import { useCan } from '../contexts/MeContext'
import { useState } from 'react'
import { DownloadMenu } from './DownloadMenu'
import { useDownloadKinds } from '../lib/useDownloadKinds'
import { BookPlus, Crop as CropIcon, Download, Heart, Info, Paintbrush, RotateCw, SlidersHorizontal, Sparkles, Trash2, X, Eye, EyeOff } from 'lucide-react'
import { Action } from './DetailControls'
import { ConfirmPopover } from './ConfirmPopover'

/**
 * The row of actions over a photograph.
 *
 * Every button is optional and absent unless the page hands over a handler —
 * "Add to album" spent a while rendering nowhere for exactly that reason, and
 * a person's page has no business offering some of these at all.
 *
 * Crop is hidden for video, where there is nothing sensible to do with a
 * rectangle.
 */
export function DetailToolbar({
  item, wide, favourited, showInfo, confirmDelete,
  onClose, onToggleFavourite, onAddToAlbum, onRotate, onStartCrop, onCrop, onRestore, onFill, onTone,
  repair, hidden, onHide,
  onDownload, onDelete, onConfirmDelete, onToggleInfo,
}) {
  const kinds = useDownloadKinds()
  const canAddToAlbums = useCan('CAN_ADD_TO_ALBUMS')
  const [picking, setPicking] = useState(false)
  return (
    <>
          <Action label="Close" onClick={onClose}><X size={17} /></Action>

          <div style={{ flex: 1 }} />

          {onToggleFavourite && (
            <Action
              label={favourited ? 'Remove from favourites' : 'Add to favourites'}
              onClick={() => onToggleFavourite(item)}
            >
              <Heart
                size={20}
                fill={favourited ? '#e8384f' : 'none'}
                color={favourited ? '#e8384f' : 'currentColor'}
              />
            </Action>
          )}
          {onAddToAlbum && canAddToAlbums && (
            <Action label="Add to album" onClick={() => onAddToAlbum(item)}>
              <BookPlus size={17} />
            </Action>
          )}
          {onRotate && !item.is_video && (
            <Action label="Rotate" onClick={onRotate}>
              <RotateCw size={17} />
            </Action>
          )}
          {onCrop && !item.is_video && (
            <Action
              label="Crop"
              onClick={onStartCrop}
            >
              <CropIcon size={17} />
            </Action>
          )}
          {onTone && !item.is_video && (
            <Action label="Adjust light" onClick={onTone}>
              <SlidersHorizontal size={17} />
            </Action>
          )}
          {onRestore && !item.is_video && (
            // Scratch removal and color, for scanned prints of a size
            // the graphics card can hold. `repair` (from the photo's detail)
            // says whether it can run here and, if not, why.
            <Action label="Repair, sharpen or colorize" onClick={onRestore}
                    disabled={repair && !repair.ok ? repair.reason : undefined}>
              <Sparkles size={17} />
            </Action>
          )}
          {onFill && !item.is_video && (
            <Action label="Fill a missing piece" onClick={onFill}
                    disabled={repair && !repair.ok ? repair.reason : undefined}>
              <Paintbrush size={17} />
            </Action>
          )}
          {onHide && (
            <Action label={hidden ? 'Unhide — back in the gallery' : 'Hide from the gallery'}
                    onClick={() => onHide(item, !hidden)}>
              {hidden ? <Eye size={17} /> : <EyeOff size={17} />}
            </Action>
          )}
          {onDownload && kinds.length > 0 && (
            <span style={{ position: 'relative' }}>
              {/* One kind allowed: download it straight away, no menu. */}
              <Action label={kinds.length === 1 ? kinds[0].label : 'Download'}
                      onClick={() => (kinds.length === 1 ? onDownload(item, kinds[0].kind) : setPicking(v => !v))}>
                <Download size={17} />
              </Action>
              {picking && (
                <DownloadMenu kinds={kinds} onPick={kind => onDownload(item, kind)}
                              onClose={() => setPicking(false)} />
              )}
            </span>
          )}
          {onDelete && (
            <span style={{ position: 'relative' }}>
              <Action label="Delete" onClick={() => onConfirmDelete(true)} danger>
                <Trash2 size={17} />
              </Action>
              {confirmDelete && (
                <ConfirmPopover
                  align="right"
                  message="Move this to the trash?"
                  detail="It goes to the Trash (Admin → Trash), and Restore brings it back with its faces, albums and favorites."
                  confirmLabel="Yes, delete"
                  onCancel={() => onConfirmDelete(false)}
                  onConfirm={async () => {
                    await onDelete(item)
                    onConfirmDelete(false)
                  }}
                />
              )}
            </span>
          )}
          {/* Only useful where the panel is a panel. On a narrow screen it is
              simply below the photograph, and you scroll to it. */}
          {wide && (
            <Action
              label={showInfo ? 'Hide details' : 'Show details'}
              onClick={onToggleInfo}
            >
              <Info size={17} />
            </Action>
          )}
    </>
  )
}
