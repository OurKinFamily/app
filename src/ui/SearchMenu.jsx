import { ArrowRight, ChevronRight, SlidersHorizontal, MapPin, Users, Image, BookOpen, Flag } from 'lucide-react'
import { C } from './tokens'
import { mediaUrl, thumbUrl } from '../lib/media'

/**
 * The drop-down under the header's search field: results sorted by kind.
 *
 * Told, not asking. It is handed the groups already matched and trimmed and
 * which row the keyboard is on; it fetches nothing and knows no routes, so the
 * style guide can drive it with fixtures and the header with the api.
 *
 * `groups` is [{ key, label, items: [{ title, subtitle, thumb }], total }].
 * Rows are numbered straight down through every group, which is the order the
 * arrow keys walk, so `active` is a single index.
 */

const KINDS = {
  people: { label: 'People', icon: Users, shape: 'round' },
  places: { label: 'Places', icon: MapPin, shape: 'pin' },
  albums: { label: 'Albums', icon: Image, shape: 'square' },
  scrapbooks: { label: 'Scrapbooks', icon: BookOpen, shape: 'square' },
  groups: { label: 'Groups', icon: Flag, shape: 'badge' },
}

function Highlight({ text, query }) {
  const q = query.trim().toLowerCase()
  const at = q ? text.toLowerCase().indexOf(q) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <b style={{ fontWeight: 600, color: C.text }}>{text.slice(at, at + q.length)}</b>
      {text.slice(at + q.length)}
    </>
  )
}

function Thumb({ kind, item }) {
  const { shape, icon: Icon } = KINDS[kind]
  const box = {
    width: 40, height: 40, flex: 'none', display: 'grid', placeItems: 'center',
    borderRadius: shape === 'round' || shape === 'pin' ? '50%' : 8,
    background: shape === 'pin' ? '#e6f4ea' : C.hover, overflow: 'hidden',
  }
  if (item.thumb) {
    const src = kind === 'people' ? mediaUrl(item.thumb) : thumbUrl(item.thumb)
    return <img src={src} alt="" loading="lazy" style={{ ...box, objectFit: 'cover' }} />
  }
  if (kind === 'people') {
    const initials = item.title.split(/\s+/).filter(w => /^[A-Z]/.test(w))
      .map(w => w[0]).slice(0, 2).join('')
    return <span style={{ ...box, fontSize: 14, fontWeight: 500, color: C.muted }}>{initials}</span>
  }
  return (
    <span style={box}>
      <Icon size={18} color={shape === 'pin' ? '#137333' : C.muted} />
    </span>
  )
}

function GroupHeader({ kind, label, shown, total, onSeeAll }) {
  const Icon = KINDS[kind].icon
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '14px 20px 6px', fontSize: 12, fontWeight: 500,
      letterSpacing: '.06em', textTransform: 'uppercase', color: C.muted,
    }}>
      <Icon size={14} />
      <span style={{ flex: 1 }}>{label}</span>
      {total > shown && (
        <button type="button" onMouseDown={e => { e.preventDefault(); onSeeAll() }} style={{
          border: 0, background: 'transparent', cursor: 'pointer', padding: 0,
          fontSize: 12, fontWeight: 500, letterSpacing: 0, textTransform: 'none',
          color: C.activeText, display: 'inline-flex', alignItems: 'center', gap: 4,
        }}>
          See all {total} <ArrowRight size={12} />
        </button>
      )}
    </div>
  )
}

// A few photographs from the row — its person's, its town's, its album's —
// small squares on the right, so a name arrives with a face to it.
function Samples({ paths }) {
  if (!paths?.length) return null
  return (
    <div style={{ display: 'flex', gap: 4, flex: 'none', marginLeft: 8 }}>
      {paths.map(p => (
        <img key={p} src={thumbUrl(p)} alt="" loading="lazy" style={{
          width: 40, height: 40, borderRadius: 6, objectFit: 'cover', background: C.hover,
        }} />
      ))}
    </div>
  )
}

function Row({ kind, item, query, active, onPick, onHover, onOpenPage }) {
  return (
    <div
      role="option"
      aria-selected={active}
      onMouseEnter={onHover}
      onMouseDown={e => { e.preventDefault(); onPick?.(kind, item) }}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '6px 20px', minHeight: 52, cursor: 'pointer',
        background: active ? C.hover : 'transparent',
        boxShadow: active ? `inset 3px 0 0 ${C.activeText}` : 'none',
      }}
    >
      <Thumb kind={kind} item={item} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{
          fontSize: 15, color: '#3c4043', whiteSpace: 'nowrap',
          overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          <Highlight text={item.title} query={query} />
        </div>
        {item.subtitle && (
          <div style={{
            fontSize: 13, color: C.muted, marginTop: 1, whiteSpace: 'nowrap',
            overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            <Highlight text={item.subtitle} query={query} />
          </div>
        )}
      </div>
      <Samples paths={item.samples} />
      {/* A person or circle row narrows the gallery; the chevron goes to
          their own page. */}
      {(kind === 'people' || kind === 'groups') && onOpenPage && (
        <button
          type="button"
          aria-label={`Open ${item.title}’s page`}
          title="Open their page"
          onMouseDown={e => { e.preventDefault(); e.stopPropagation(); onOpenPage(kind, item) }}
          onMouseEnter={e => { e.currentTarget.style.background = C.border }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
          style={{
            display: 'grid', placeItems: 'center', width: 36, height: 36, flex: 'none',
            marginRight: -8, border: 0, borderRadius: '50%', background: 'transparent',
            color: C.muted, cursor: 'pointer',
          }}
        >
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
}

function Footer({ onAdvanced }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '10px 20px', borderTop: `1px solid ${C.border}`, marginTop: 8,
    }}>
      <button type="button" onMouseDown={e => { e.preventDefault(); onAdvanced?.() }} style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, height: 36,
        padding: '0 14px', marginLeft: -14, border: 0, borderRadius: 18,
        background: 'transparent', color: C.activeText, fontSize: 14,
        fontWeight: 500, cursor: 'pointer',
      }}>
        <SlidersHorizontal size={16} /> Advanced search
      </button>
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: 12, color: C.muted }}>
        ↑↓ to move · Enter to open · Esc to close
      </span>
    </div>
  )
}

export function SearchMenu({ query, groups, active = -1, onActive, onPick, onOpenPage, onSeeAll, onAdvanced }) {
  const visible = groups.filter(g => g.items.length)
  // Where each group's first row sits in the one straight-down numbering.
  const starts = visible.map((_, gi) =>
    visible.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0))
  return (
    <div role="listbox" aria-label="Search results" style={{
      background: C.bg, borderRadius: '0 0 24px 24px',
      boxShadow: '0 6px 16px rgba(32,33,36,.18)',
      borderTop: `1px solid ${C.border}`,
      maxHeight: 'min(70vh, 640px)', overflowY: 'auto', paddingBottom: 4,
    }}>
      {visible.length === 0 && (
        <div style={{ padding: '22px 20px 10px', fontSize: 14, color: C.muted }}>
          Nothing in the archive matches “{query}”.
        </div>
      )}
      {visible.map((g, gi) => (
        <section key={g.key}>
          <GroupHeader
            kind={g.key} label={KINDS[g.key].label}
            shown={g.items.length} total={g.total ?? g.items.length}
            onSeeAll={() => onSeeAll?.(g.key)}
          />
          {g.items.map((item, j) => {
            const i = starts[gi] + j
            return (
              <Row
                key={`${g.key}:${i}`} kind={g.key} item={item} query={query}
                active={i === active} onHover={() => onActive?.(i)} onPick={onPick}
                onOpenPage={onOpenPage}
              />
            )
          })}
        </section>
      ))}
      <Footer onAdvanced={onAdvanced} />
    </div>
  )
}
