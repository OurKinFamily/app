/**
 * The arithmetic of turning a photograph.
 *
 * A turn is whole quarters plus a tilt of at most 45° either way. The two are
 * saved differently: quarters move the file's blocks around and lose nothing,
 * a tilt has to redraw the picture and trim the corners it leaves empty.
 */

const TILT_MAX = 45

/** Steps like 0.1 add up to 0.30000000000000004; a tenth is all we offer. */
const tenth = v => Math.round(v * 10) / 10

export const LEVEL = { quarter: 0, tilt: 0 }

/** Any angle as quarters (0, 90, 180, 270) and what is left over. */
export function splitTurn(angle) {
  const quarters = Math.round(angle / 90)
  return { quarter: (((quarters * 90) % 360) + 360) % 360, tilt: tenth(angle - quarters * 90) }
}

/** Turn a bit further, rolling into the next quarter once past 45°. */
export function addTurn({ quarter, tilt }, degrees) {
  const next = tenth(tilt + degrees)
  if (Math.abs(next) <= TILT_MAX) return { quarter, tilt: next }
  return splitTurn(quarter + next)
}

/** How big a picture gets when it is tilted and keeps its corners. */
export function tiltedSize(w, h, tilt) {
  const r = (Math.abs(tilt) * Math.PI) / 180
  const [cos, sin] = [Math.cos(r), Math.sin(r)]
  return { w: w * cos + h * sin, h: w * sin + h * cos }
}

/** The largest upright rectangle with no empty corner in it, after a tilt. */
export function trimmedSize(w, h, tilt) {
  if (!tilt) return { w, h }
  const r = (Math.abs(tilt) * Math.PI) / 180
  const [cos, sin] = [Math.cos(r), Math.sin(r)]
  const [long, short] = [Math.max(w, h), Math.min(w, h)]
  if (short <= 2 * sin * cos * long || Math.abs(sin - cos) < 1e-9) {
    // Long and thin, or near 45°: two corners touch the long sides.
    const half = short / 2
    return w >= h ? { w: half / sin, h: half / cos } : { w: half / cos, h: half / sin }
  }
  const cos2 = cos * cos - sin * sin
  return { w: (w * cos - h * sin) / cos2, h: (h * cos - w * sin) / cos2 }
}

/**
 * That rectangle as the crop the server wants: pixels of the tilted picture.
 * A pixel is shaved off each side so rounding can't leave a white sliver.
 */
export function trimRect(w, h, tilt) {
  const all = tiltedSize(w, h, tilt)
  const keep = trimmedSize(w, h, tilt)
  return {
    x: Math.ceil((all.w - keep.w) / 2) + 1,
    y: Math.ceil((all.h - keep.h) / 2) + 1,
    w: Math.floor(keep.w) - 3,
    h: Math.floor(keep.h) - 3,
    angle: tilt,
  }
}

/** How much to shrink a turned photograph so its corners stay in the pane. */
export function fitScale(angle) {
  const r = (Math.abs(angle) * Math.PI) / 180
  return 1 / (Math.cos(r) + Math.sin(r))
}
