import { memo } from 'react'
import { CircleMinus, Image } from 'lucide-react'
import { MediaTile } from './MediaTile'
import { mediaTileProps, formatDuration } from './mediaTileProps'

/**
 * One tile in the grid, memoised.
 *
 * MediaTile is itself memoised, but that achieves nothing when the caller hands
 * it fresh JSX children and inline arrow callbacks on every render — memo
 * compares props shallowly and a new object never matches. This wrapper takes
 * only primitives and stable callbacks, builds the children itself, and so can
 * genuinely skip re-rendering.
 *
 * It matters more since virtualisation: a month re-renders whenever the scroll
 * window moves, and a busy month is a thousand tiles.
 */
function GridTileBase({
  item, width, height, priority, version,
  selected, favourited, selectionMode,
  onOpen, onToggleSelect, onToggleFavourite, onLongPress,
  isCover, onSetCover, onRemove,
}) {
  const duration = item.is_video && formatDuration(item.duration)
  return (
    <div
      data-media-path={item.path}
      style={{ width, height, flex: '0 0 auto' }}
    >
      <MediaTile
        {...mediaTileProps(item, version)}
        priority={priority}
        selected={selected}
        selectionMode={selectionMode}
        onLongPress={onLongPress}
        onToggleSelect={(next, e) => onToggleSelect(item.path, next, e)}
        onClick={e => onOpen(item, e)}
      >
        <MediaTile.Top justify="space-between">
          {selected
            ? <MediaTile.Checkbox
                checked
                onChange={(v, e) => onToggleSelect(item.path, false, e)}
              />
            : <MediaTile.OnHover>
                <MediaTile.Checkbox
                  onChange={(v, e) => onToggleSelect(item.path, true, e)}
                />
              </MediaTile.OnHover>}

          {/* A favourited heart stays put: state worth seeing across a whole
              grid, not a control you reach for. */}
          {/* No toggle (no CAN_FAVORITE) means no heart at all. */}
          {onToggleFavourite && (favourited
            ? <MediaTile.Favourite favourited onChange={() => onToggleFavourite(item)} />
            : <MediaTile.OnHover>
                <MediaTile.Favourite onChange={() => onToggleFavourite(item)} />
              </MediaTile.OnHover>)}
        </MediaTile.Top>

        {/* On an album page: the cover says so, and any tile offers to become
            it or to leave the album — each only when its handler is passed,
            i.e. allowed. */}
        {(duration || isCover || onSetCover || onRemove) && (
          <MediaTile.Bottom justify="space-between">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {isCover && <span style={coverBadge}><Image size={12} /> Cover</span>}
              {(onRemove || (onSetCover && !isCover)) && (
                <MediaTile.OnHover>
                  {onSetCover && !isCover && (
                    <MediaTile.Control label="Use as album cover" onClick={() => onSetCover(item.path)}>
                      <Image size={16} />
                    </MediaTile.Control>
                  )}
                  {onRemove && (
                    <MediaTile.Control label="Remove from album" onClick={() => onRemove(item.path)}>
                      <CircleMinus size={16} />
                    </MediaTile.Control>
                  )}
                </MediaTile.OnHover>
              )}
            </span>
            {duration && (
              <span style={{
                color: '#fff', fontSize: 12, fontWeight: 500,
                textShadow: '0 1px 2px rgba(0,0,0,.6)',
              }}>
                {duration}
              </span>
            )}
          </MediaTile.Bottom>
        )}
      </MediaTile>
    </div>
  )
}

const coverBadge = {
  display: 'inline-flex', alignItems: 'center', gap: 4,
  padding: '2px 8px', borderRadius: 999, fontSize: 11.5, fontWeight: 500,
  color: '#fff', background: 'rgba(0,0,0,.55)',
}

export const GridTile = memo(GridTileBase)
