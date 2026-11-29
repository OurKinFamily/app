import { useCallback, useState } from 'react'

/**
 * Run the restoration, look at it, then decide.
 *
 * The middle step is the point. A restoration is a machine's opinion about
 * what a photograph used to look like — usually a good one, and "usually" is
 * why nothing is written until somebody says so.
 *
 * Discarding costs only the fifteen seconds it took: the original was never
 * touched, so there is nothing to undo.
 */
export function useRestoreFlow({
  item, onRestorePreview, onRestoreDiscard, onRestoreApply, onDone,
}) {
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const start = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      setResult(await onRestorePreview(item))
    } catch (e) {
      setResult(null)
      setError(readable(e.message))
    } finally {
      setBusy(false)
    }
  }, [item, onRestorePreview])

  const dismissError = useCallback(() => setError(null), [])

  const discard = useCallback(async () => {
    setResult(null)
    await onRestoreDiscard?.(item)
  }, [item, onRestoreDiscard])

  const keep = useCallback(async () => {
    setBusy(true)
    try {
      await onRestoreApply(item)
      setResult(null)
      onDone?.()
    } finally {
      setBusy(false)
    }
  }, [item, onRestoreApply, onDone])

  return { result, busy, error, start, discard, keep, dismissError }
}

/** The pipeline's own words, tidied where they are known to be cryptic. */
function readable(message = '') {
  if (/out of memory|no output|produced no/i.test(message)) {
    return 'It may be too large or too detailed for the repair model, or the '
      + 'graphics card was busy with something else. You can try again later.'
  }
  return message || 'The repair didn’t work.'
}
