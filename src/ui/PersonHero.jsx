import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from './Avatar'
import { lifespan } from '../lib/lifespan'
import { mediaUrl } from '../lib/media'
import { HeroMosaic } from './HeroMosaic'
import { heroContent, heroShell, heroTitle } from './heroStyles'
import { displayName, otherName } from '../lib/people'
import { useRelationship } from '../lib/useRelationship'
import { usePersonStats } from '../lib/usePersonStats'

/**
 * The top of a person's page.
 *
 * v1 showed one cover photograph, chosen by hand. One frame has to stand for a
 * whole life, and on this archive that frame is usually a soft video still with
 * somebody's head cropped off. So the hero is now a mosaic of their faces
 * across the years — the thing this archive has that nothing else does. It
 * needs no curation, it is different on every person, and it degrades
 * gracefully: fewer photographs, fewer tiles.
 *
 * The mosaic itself (blur, gradient, tiling) is HeroMosaic, shared with the
 * album page.
 *
 * There is no "change cover" control any more; there is nothing to choose.
 * The portrait is still chosen by hand, so the pencil lives on the avatar.
 */

export function PersonHero({ person, photos, isAdmin, onPickAvatar }) {
  const [overAvatar, setOverAvatar] = useState(false)
  const relationship = useRelationship(person.id)
  const stats = usePersonStats(person.id)
  const years = lifespan(person)

  const facts = [
    years,
    person.maiden_name ? `née ${person.maiden_name}` : null,
    person.birth_place,
  ].filter(Boolean).join(' · ')

  const figures = stats ? [
    stats.photos > 0 && { label: 'Photographs', value: stats.photos },
    stats.videos > 0 && { label: 'Videos', value: stats.videos },
    stats.ancestors > 0 && { label: 'Ancestors', value: stats.ancestors, to: 'ancestry' },
    stats.collections > 0 && { label: 'Collections', value: stats.collections, to: 'scrapbook' },
    stats.groups > 0 && { label: 'Circles', value: stats.groups, to: 'circles' },
  ].filter(Boolean) : []

  return (
    <header style={heroShell}>
      <HeroMosaic paths={photos} />

      <div style={heroContent}>
        <span
          style={{ position: 'relative', lineHeight: 0, marginBottom: 14 }}
          onMouseEnter={() => setOverAvatar(true)}
          onMouseLeave={() => setOverAvatar(false)}
        >
          <span style={{
            display: 'block', borderRadius: '50%', lineHeight: 0,
            border: '3px solid rgba(255,255,255,.9)',
            boxShadow: '0 2px 14px rgba(0,0,0,.5)',
          }}>
            <Avatar
              name={person.name}
              src={person.avatar ? mediaUrl(person.avatar) : null}
              size={92}
            />
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={onPickAvatar}
              onFocus={() => setOverAvatar(true)}
              onBlur={() => setOverAvatar(false)}
              aria-label="Change portrait"
              title="Change portrait"
              style={{
                position: 'absolute', right: -2, bottom: 2,
                display: 'grid', placeItems: 'center', width: 28, height: 28,
                borderRadius: '50%', border: '2px solid rgba(255,255,255,.9)',
                background: 'rgba(20,22,26,.92)', color: '#fff', cursor: 'pointer',
                // Hidden until wanted, but never removed from the tree: a
                // keyboard user still tabs to it, and focus brings it back.
                opacity: overAvatar ? 1 : 0,
                transition: 'opacity .14s ease',
              }}
            >
              <Pencil size={12} />
            </button>
          )}
        </span>

        {relationship && (
          <div style={{
            fontSize: 11.5, letterSpacing: '.14em', textTransform: 'uppercase',
            opacity: 0.8, marginBottom: 6,
          }}>
            {relationship}
          </div>
        )}

        <h1 style={heroTitle}>
          {displayName(person)}
        </h1>
        {/* The name they go by, when it isn't just their first name. */}
        {otherName(person) && (
          <div style={{ fontSize: 16, opacity: 0.9, marginTop: 6 }}>&ldquo;{otherName(person)}&rdquo;</div>
        )}

        {/* Their own hand, cut from a record. The hero is dark, so the white ink. */}
        {person.signature_light && (
          <img
            src={mediaUrl(person.signature_light)}
            alt={`${displayName(person)}’s signature`}
            style={{ width: 300, maxWidth: '80%', marginTop: 8, opacity: 0.9, filter: 'drop-shadow(0 1px 6px rgba(0,0,0,.6))' }}
          />
        )}

        {facts && (
          <div style={{ fontSize: 14, opacity: 0.85, marginTop: 7 }}>{facts}</div>
        )}

        {figures.length > 0 && (
          <div style={{
            display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
            gap: 34, marginTop: 22,
          }}>
            {figures.map(f => {
              const body = (
                <>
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
                    {f.label}{f.detail ? ` · ${f.detail}` : ''}
                  </span>
                </>
              )
              return f.to
                ? (
                  <Link
                    key={f.label}
                    to={`../${f.to}`}
                    relative="path"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    {body}
                  </Link>
                )
                : <div key={f.label}>{body}</div>
            })}
          </div>
        )}
      </div>
    </header>
  )
}
