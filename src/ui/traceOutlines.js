const WIDTH = 900     // plenty for glowing lines, and quick to work out
const QUIET = 24      // softer edges than this are grain, not outlines

/** Draw IMAGE's outlines onto CANVAS in see-through gold (a Sobel filter). */
export function traceOutlines(image, canvas) {
  const w = WIDTH
  const h = Math.round(w * image.naturalHeight / image.naturalWidth)
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.filter = 'grayscale(1) blur(1.2px)'
  context.drawImage(image, 0, 0, w, h)
  const { data } = context.getImageData(0, 0, w, h)
  const at = (x, y) => data[(y * w + x) * 4]
  const lines = context.createImageData(w, h)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const across = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)
        - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)
      const down = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)
        - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)
      lines.data.set([255, 206, 120, (Math.hypot(across, down) - QUIET) * 2.6], (y * w + x) * 4)
    }
  }
  context.putImageData(lines, 0, 0)
}
