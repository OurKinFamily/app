import { useCallback, useEffect, useState } from 'react'
import { discardVersions, findMarks, restoreStatus, startRestore } from './restoreApi'

const CHECK_EVERY_MS = 1500
const SHARPEN_MAX_SIDE = 2500   // as the API: larger scans would come out softer

const NOTHING_YET = { steps: ['repair', 'color'], colors: '' }
const NO_HOLE = { steps: ['fill'], text: '' }

/**
 * Repair, sharpen and colorize, one step at a time:
 *
 *   ask      what should be done?
 *   finding  looking for damage and faces (a few seconds)
 *   mark     correct the marks by hand: the detector mistakes pins for dust
 *   protect  see which faces sharpening leaves alone, and add any it missed
 *   hole     or, from the paintbrush: mark what is missing, and say what it was
 *   results  versions arrive one by one; keep one, or none
 *
 * Nothing is written to the photograph until a version is kept. A restoration
 * is a machine's opinion about what a photograph used to look like — usually a
 * good one, and "usually" is why somebody looks first.
 */
export function useRestoreFlow({ item, year = '', onRestoreApply, onDone }) {
  const [step, setStep] = useState(null)
  const [job, setJob] = useState(NOTHING_YET)
  const [found, setFound] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const running = step === 'results' && status?.state === 'running'

  const attempt = useCallback(async work => {
    setBusy(true)
    setError(null)
    let failure = null
    try {
      await work()
    } catch (e) {
      failure = e.message
    }
    setError(failure)
    setBusy(false)
    return failure === null
  }, [])

  // Keep asking while it works. Each answer is a new object, which is what
  // schedules the next question.
  useEffect(() => {
    if (!running) return undefined
    let current = true
    const timer = setTimeout(async () => {
      try {
        const next = await restoreStatus(item)
        if (current) setStatus(next)
      } catch {
        // A missed answer isn't a failed job: ask again.
        if (current) setStatus(s => ({ ...s }))
      }
    }, CHECK_EVERY_MS)
    return () => { current = false; clearTimeout(timer) }
  }, [running, status, item])

  // Versions nobody decided on, from before a reload: pick up there.
  const pickUp = useCallback(async () => {
    const earlier = await restoreStatus(item)
    if (earlier.state !== 'running' && !earlier.versions.length) return false
    setStatus(earlier)
    setStep('results')
    return true
  }, [item])

  const open = useCallback(() => attempt(async () => {
    setJob({ ...NOTHING_YET, colors: year })
    setStep('ask')
    await pickUp()
  }), [attempt, pickUp, year])

  // Faces are found first, so the brush can't mark one.
  const toHole = useCallback(async () => {
    setFound(await findMarks(item, { damage: false, faces: true, tight: true }))
    setStep('hole')
  }, [item])
  const openFill = useCallback(() => attempt(async () => {
    setJob(NO_HOLE)
    setStatus(null)
    setStep('finding')
    if (!await pickUp()) await toHole()
  }), [attempt, pickUp, toHole])

  const run = useCallback(details => attempt(async () => {
    setStatus(await startRestore(item, details))
    setStep('results')
  }), [attempt, item])

  const choose = useCallback(async choice => {
    setJob(choice)
    const damage = choice.steps.includes('repair')
    const faces = choice.steps.includes('sharpen')
    if (!damage && !faces) return run(choice)
    setStep('finding')
    const ok = await attempt(async () => setFound(await findMarks(item, { damage, faces })))
    setStep(!ok ? 'ask' : damage ? 'mark' : 'protect')
    return ok
  }, [attempt, item, run])

  const useMarks = useCallback(marks => {
    const next = { ...job, marks }
    if (!job.steps.includes('sharpen')) return run(next)
    setJob(next)
    return setStep('protect')
  }, [job, run])
  const useProtect = useCallback(protect => run({ ...job, protect }), [job, run])
  const useHole = useCallback((marks, text) => {
    const next = { steps: ['fill'], text, marks }
    setJob(next)
    return run(next)
  }, [run])
  const remark = useCallback(async () => {
    setStep('finding')
    if (!await attempt(toHole)) setStep('results')
  }, [attempt, toHole])

  // Told by the versions, not the job: after a reload the job isn't known.
  const filling = job.steps[0] === 'fill' || !!status?.versions.some(v => v.name.startsWith('filled'))
  const more = useCallback(() => run(filling ? { steps: ['fill'], more: true }
    : { steps: ['color'], colors: job.colors, more: true }), [filling, job, run])
  const back = useCallback(() => { setError(null); setStep('ask') }, [])

  const close = useCallback(() => attempt(async () => {
    await discardVersions(item)
    setStep(null)
    setStatus(null)
  }), [attempt, item])

  // Back to the versions, if the marks were only being changed.
  const leaveHole = useCallback(() => (status?.versions.length ? setStep('results') : close()), [status, close])

  const keep = useCallback((version, contrast) => attempt(async () => {
    await onRestoreApply(item, version, contrast)
    setStep(null)
    setStatus(null)
    onDone?.()
  }), [attempt, item, onRestoreApply, onDone])

  const tooLarge = Math.max(item?.width ?? 0, item?.height ?? 0) > SHARPEN_MAX_SIDE

  return {
    step, job, found, tooLarge, status, running, busy, error, filling,
    open, openFill, choose, useMarks, useProtect, useHole, remark: job.marks && filling ? remark : undefined,
    more, back, leaveHole, close, keep,
  }
}
