import { useCallback, useEffect, useRef, useState } from 'react'

const UNDOS = 15

/**
 * Marks painted over a photograph: painting, erasing and undoing on a canvas
 * the size of the photograph. MaskStage shows it.
 *
 * marksUrl    what was found, to correct; its size is the canvas's size
 * blockedUrl  instead of marksUrl: start empty, at this picture's size, and
 *             never leave a mark where it is opaque (faces, when filling a hole)
 * initial     marks made earlier, to start from
 */
export function useMaskCanvas({ marksUrl, blockedUrl, initial, color }) {
  const canvasRef = useRef(null)
  const blocked = useRef(null)
  const stroke = useRef(null)
  const history = useRef([])
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [undos, setUndos] = useState(0)

  useEffect(() => {
    let current = true
    Promise.all([load(marksUrl ?? blockedUrl), initial && load(initial)]).then(([found, earlier]) => {
      const canvas = canvasRef.current
      if (!current || !canvas) return
      canvas.width = found.naturalWidth
      canvas.height = found.naturalHeight
      if (blockedUrl) blocked.current = found
      const start = blockedUrl ? earlier : found
      if (start) canvas.getContext('2d').drawImage(start, 0, 0)
      setEmpty(isEmpty(canvas))
      setReady(true)
    }).catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [marksUrl, blockedUrl, initial])

  const keepOff = context => {
    if (!blocked.current) return
    context.globalCompositeOperation = 'destination-out'
    context.drawImage(blocked.current, 0, 0)
  }

  const remember = () => {
    history.current = [...history.current.slice(1 - UNDOS), copyOf(canvasRef.current)]
    setUndos(history.current.length)
  }

  const point = e => {
    const canvas = canvasRef.current
    const box = canvas.getBoundingClientRect()
    const scale = canvas.width / box.width
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, scale }
  }

  /** SIZE is on screen, in pixels. */
  const draw = (e, { erasing, size }) => {
    if (!stroke.current) return
    const context = canvasRef.current.getContext('2d')
    const to = point(e)
    const from = stroke.current
    context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
    context.strokeStyle = color
    context.lineCap = 'round'
    context.lineWidth = size * to.scale
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
    keepOff(context)
    stroke.current = to
  }

  const begin = (e, brush) => {
    remember()
    stroke.current = point(e)
    draw(e, brush)
  }

  const end = () => {
    if (!stroke.current) return
    stroke.current = null
    setEmpty(isEmpty(canvasRef.current))
  }

  const replace = picture => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (picture) context.drawImage(picture, 0, 0)
    setEmpty(isEmpty(canvas))
  }

  const undo = () => {
    replace(history.current.pop())
    setUndos(history.current.length)
  }

  const clear = () => { remember(); replace(null) }

  /** Add a picture of marks, of any size, to the ones there. */
  const add = picture => {
    remember()
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    context.globalCompositeOperation = 'source-over'
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    keepOff(context)
    setEmpty(isEmpty(canvas))
  }

  const result = useCallback(() => canvasRef.current.toDataURL('image/png'), [])

  return { canvasRef, ready, failed, empty, undos, point, begin, draw, end, undo, clear, add, result }
}

export function load(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })
}

function copyOf(canvas) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  return copy
}

function isEmpty(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < data.length; i += 4) if (data[i] > 127) return false
  return true
}
