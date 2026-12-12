const VIDEO_EXTS = new Set(['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v', 'mts', 'mpg', 'mpeg'])
const AUDIO_EXTS = new Set(['mp3', 'm4a', 'wav', 'flac', 'ogg', 'aac'])

// Bump when thumbs/medium/proxies are regenerated and you need to invalidate
// browser caches. The server sends `Cache-Control: immutable, max-age=1w`, so
// the only way to force a refetch is a new URL. Append `?v=<MEDIA_VERSION>` to
// every /api/media/* URL.
//
// 2 (2026-11-14): 4,415 videos gained H.264/AAC web proxies. Anyone who had
// opened one of those albums before had the undecodable original cached for a
// week under the identical URL, so the fix was invisible to them -- which is
// exactly the trap the crop-not-showing-on-staging report fell into as well.
//
// 3 (2026-11-28): the api stopped sending `immutable` and now answers
// conditional requests, so an edited photo refreshes everywhere by itself.
// This bump is to orphan every entry cached under the OLD immutable header --
// those refuse to revalidate for a week whatever the server now says, and a
// hard reload does not reach them: the lightbox <img> is created by React
// after load, and Chrome's reload bypass only covers the initial navigation
// and its immediate subresources, not requests JavaScript makes afterwards.
// "Disable cache" in devtools was the only thing that worked. See app #115.
//
// Bumping this should not be needed again for in-place edits. The api now
// carries each file's mtime in the urls it returns (config.with_v), so an
// edited file changes its own url. This constant is only a fallback for urls
// the frontend builds itself, such as a deep link to a photo the gallery has
// not loaded.
export const MEDIA_VERSION = 3

function v(url) {
  return url + '?v=' + MEDIA_VERSION
}

export function isVideo(path) {
  return VIDEO_EXTS.has(path?.split('.').pop()?.toLowerCase())
}

/** A sound recording, by extension -- the api's AUDIO_EXTS, kept in step. */
export function isAudio(path) {
  return AUDIO_EXTS.has(path?.split('.').pop()?.toLowerCase())
}

export function mediaUrl(path) {
  return v(`/api/media/${path}`)
}

export function thumbUrl(path) {
  // Strip leading archive/ — thumb server stores relative to archive root
  return v(`/api/media/thumb/${path.replace(/^archive\//, '')}`)
}

export function mediumUrl(path) {
  // Unlike thumbUrl, the medium endpoint resolves the source file from path AS-IS
  // (settings.photos_root / path). Stripping "archive/" would point at the wrong file.
  return v(`/api/media/medium/${path}`)
}

