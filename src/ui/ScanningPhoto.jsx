import { useRef } from 'react'
import { traceOutlines } from './traceOutlines'

/**
 * A photograph being studied: a line of light reads down it, leaving contrast
 * and gold outlines that fade behind it. Only a waiting state — it doesn't
 * show what the AI is really doing. The look is in index.css (.scanning).
 */
export function ScanningPhoto({ src, maxHeight }) {
  const outlines = useRef(null)
  const size = { maxWidth: 'calc(100vw - 32px)', maxHeight }
  return (
    <div className="scanning">
      <img src={src} alt="The photo being worked on" className="scanning-photo" style={size}
           onLoad={e => traceOutlines(e.currentTarget, outlines.current)} />
      <img src={src} alt="" className="scanning-contrast" style={size} />
      <canvas ref={outlines} aria-hidden="true" className="scanning-outlines" />
      <div className="scanning-line" />
    </div>
  )
}
