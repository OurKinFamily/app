/**
 * Click a hole and get all of it: everything joined to the clicked spot that
 * has about the same color, as a torn print's scanner lid does.
 *
 * Reaches a little past the edge on purpose. Marked exactly, a sliver of torn
 * paper and the lid's color bleeding into the print both survived the fill.
 */
const ALIKE = 45             // per channel, out of 255
const REACH = 1 / 60         // past the edge, as a share of the longest side
const CLOSE = 5              // specks inside the hole are part of it
const MOST = 0.8             // more than this is the photograph, not a hole

export const PICK_SIZE = 800 // longest side to look at: plenty, and quick

/** PICTURE: {data, width, height}, as a canvas gives it. Returns a 0/1 map, or null. */
export function pickHole({ data, width, height }, x, y) {
  const seed = averageAround(data, width, height, x, y)
  const alike = at => [0, 1, 2].every(c => Math.abs(data[at * 4 + c] - seed[c]) <= ALIKE)
  let hole = new Uint8Array(width * height)
  const start = y * width + x
  hole[start] = 1
  const waiting = [start]
  const visit = at => {
    if (!hole[at] && alike(at)) { hole[at] = 1; waiting.push(at) }
  }
  while (waiting.length) {
    const at = waiting.pop()
    const column = at % width
    if (column > 0) visit(at - 1)
    if (column < width - 1) visit(at + 1)
    if (at >= width) visit(at - width)
    if (at < width * (height - 1)) visit(at + width)
  }
  hole = flip(grow(flip(grow(hole, width, height, CLOSE)), width, height, CLOSE))
  if (hole.reduce((sum, v) => sum + v, 0) > MOST * hole.length) return null
  return grow(hole, width, height, Math.max(3, Math.round(Math.max(width, height) * REACH)))
}

/** The clicked color, without hanging on one speckled pixel. */
function averageAround(data, width, height, x, y) {
  const sum = [0, 0, 0]
  let count = 0
  for (let row = Math.max(0, y - 2); row <= Math.min(height - 1, y + 2); row++) {
    for (let column = Math.max(0, x - 2); column <= Math.min(width - 1, x + 2); column++) {
      for (let c = 0; c < 3; c++) sum[c] += data[(row * width + column) * 4 + c]
      count++
    }
  }
  return sum.map(v => v / count)
}

const flip = map => map.map(v => 1 - v)

/** Every marked spot, and everything within BY of it. Across, then down. */
export function grow(map, width, height, by) {
  return pass(pass(map, width, height, 1, width, by), height, width, width, 1, by)
}

// LENGTH steps of STEP along each of LINES lines, which start LINE apart.
function pass(map, length, lines, step, line, by) {
  const out = new Uint8Array(map.length)
  for (let n = 0; n < lines; n++) {
    const from = n * line
    let within = 0
    for (let i = 0; i < Math.min(by, length); i++) within += map[from + i * step]
    for (let i = 0; i < length; i++) {
      if (i + by < length) within += map[from + (i + by) * step]
      if (i - by > 0) within -= map[from + (i - by - 1) * step]
      out[from + i * step] = within > 0 ? 1 : 0
    }
  }
  return out
}
