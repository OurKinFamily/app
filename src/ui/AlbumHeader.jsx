import { useState } from 'react'
import { Lock, Pencil, Trash2, Users, Globe } from 'lucide-react'
import { ConfirmPopover } from './ConfirmPopover'
import { visibilityLabel, visibilityOf } from '../lib/albumVisibility'
import { isVideo, mediumUrl } from '../lib/media'
import { AlbumPeople } from './AlbumPeople'
import { AlbumKindPicker } from './AlbumKindPicker'
import { HeroMosaic } from './HeroMosaic'
import { heroContent, heroPill as pill, heroShell, heroTitle } from './heroStyles'
import { AlbumDownload } from './AlbumDownload'

/**
 * The top of an album: what it is called, what it is for, and who can see it.
 *
 * Built like the top of a person's page (PersonHero): the album's own
 * photographs blurred into a wall behind a big white name, the cover where a
 * person has their portrait, the figures underneath. The two pages are the
 * same kind of thing — a set of photographs gathered around something — and
 * now look it.
 *
 * While photographs are selected, Edit and Delete step aside: what you can
 * do then is about the photographs, in the SelectionBar below.
 */
export function AlbumHeader({ album, selecting, onEdit, onDelete, onSetKind }) {
  const [confirming, setConfirming] = useState(false)
  const items = album.items || []
  const count = album.total ?? items.length
  const videos = items.filter(i => i.is_video ?? isVideo(i.path)).length
  const people = album.people?.length || 0

  const figures = [
    { label: count - videos === 1 ? 'Photograph' : 'Photographs', value: count - videos },
    videos > 0 && { label: videos === 1 ? 'Video' : 'Videos', value: videos },
    people > 0 && { label: people === 1 ? 'Person' : 'People', value: people },
  ].filter(Boolean)

  return (
    <>
      <header style={heroShell}>
        <HeroMosaic paths={items.map(i => i.path)} />

        {!selecting && (
          <div style={{ position: 'absolute', top: 14, right: 14, zIndex: 2, display: 'flex', gap: 8 }}>
            {/* Each shown only when allowed: download by its own flags,
                edit and delete only when their handler is passed. */}
            <AlbumDownload paths={items.map(i => i.path)} />
            {onEdit && <button type="button" onClick={onEdit} style={round}
              aria-label="Edit album" title="Edit album">
              <Pencil size={14} />
            </button>}
            {onDelete && <button type="button" onClick={() => setConfirming(true)} style={round}
              aria-label="Delete album" title="Delete album">
              <Trash2 size={14} />
            </button>}
            {confirming && (
              <ConfirmPopover
                message={`Delete “${album.name}”? The photographs stay in the archive.`}
                confirmLabel="Delete album"
                align="right"
                onCancel={() => setConfirming(false)}
                onConfirm={onDelete}
              />
            )}
          </div>
        )}

        <div style={heroContent}>
          {album.cover_path && (
            <img
              src={mediumUrl(album.cover_path)}
              alt=""
              style={{
                width: 92, height: 92, objectFit: 'cover', borderRadius: 14,
                border: '3px solid rgba(255,255,255,.9)',
                boxShadow: '0 2px 14px rgba(0,0,0,.5)', marginBottom: 14,
              }}
            />
          )}

          {/* Where a person's page says how they're related: what kind of
              album this is — and the one fact here you change by clicking. */}
          <div style={{ marginBottom: 10 }}>
            <AlbumKindPicker kind={album.kind} canEdit={!!onSetKind} onChange={onSetKind} />
          </div>

          <h1 style={heroTitle}>{album.name}</h1>

          {album.description && (
            <p style={{
              fontSize: 15, opacity: 0.9, margin: '10px 0 0',
              maxWidth: '60ch', lineHeight: 1.5,
            }}>
              {album.description}
            </p>
          )}

          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
            justifyContent: 'center', fontSize: 13.5, opacity: 0.85, marginTop: 8,
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {{ private: <Lock size={13} />, shared: <Users size={13} />, public: <Globe size={13} /> }[visibilityOf(album)]}
              {visibilityLabel(album)}
            </span>
            {album.created_by_name && (
              <>
                <span aria-hidden="true">·</span>
                <span>Made by {album.created_by_name.split(' ')[0]}</span>
              </>
            )}
          </div>

          <div style={{
            display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
            gap: 34, marginTop: 20,
          }}>
            {figures.map(f => (
              <div key={f.label}>
                <span style={{
                  display: 'block', fontSize: 20, fontWeight: 600, lineHeight: 1.2,
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {f.value.toLocaleString()}
                </span>
                <span style={{
                  display: 'block', fontSize: 11, opacity: 0.72, marginTop: 2,
                  textTransform: 'uppercase', letterSpacing: '.07em',
                }}>
                  {f.label}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 10 }}>
            <AlbumPeople people={album.people} onDark center />
          </div>
        </div>
      </header>

    </>
  )
}

// Icon only: the pencil and the bin say it, and the tooltip spells it out.
const round = { ...pill, width: 32, padding: 0, justifyContent: 'center' }
