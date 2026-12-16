import { DamageBrush } from './DamageBrush'
import { HoleBrush } from './HoleBrush'
import { RestoreDialog } from './RestoreDialog'
import { RestoreResults } from './RestoreResults'
import { ScanningPhoto } from './ScanningPhoto'
import { complaint, note, pill, sheet } from './restoreSheet'

/** ['repair', 'sharpen', 'colorize'] → "Repair, sharpen and colorize" */
function sentence(words) {
  const text = [words.slice(0, -1).join(', '), words.at(-1)].filter(Boolean).join(' and ')
  return text[0].toUpperCase() + text.slice(1)
}

/** Whichever step of repairing, sharpening, colorizing or filling is on — lib/useRestoreFlow. */
export function RestoreFlow({ flow, before }) {
  const { step, job, busy, error } = flow
  if (step === 'ask') {
    return <RestoreDialog initial={job} tooLarge={flow.tooLarge} busy={busy} error={error}
                          onChoose={flow.choose} onClose={flow.close} />
  }
  if (step === 'finding') {
    return (
      <div role="dialog" aria-modal="true" aria-label="Looking at the photo" style={sheet}>
        <p style={note} role="status">{job.steps.includes('repair') ? 'Looking for damage…' : 'Looking for faces…'}</p>
        <div style={{ flex: 1, minHeight: 0, display: 'grid', placeItems: 'center' }}>
          {/* The same size as on the next screen, so it stays put. */}
          <ScanningPhoto src={before} maxHeight="calc(100dvh - 190px)" />
        </div>
        <div style={{ height: 80, display: 'grid', gap: 12, justifyItems: 'center' }}>
          {error && <>
            <p role="alert" style={complaint}>{error}</p>
            <button type="button" onClick={flow.close} style={pill()}>Close</button>
          </>}
        </div>
      </div>
    )
  }
  if (step === 'mark') {
    const alone = job.steps.length === 1
    const next = job.steps.includes('sharpen') ? 'Next: check the faces' : alone ? 'Repair' : 'Repair and colorize'
    return <DamageBrush key="damage" kind="damage" src={before} marksUrl={flow.found.damage_url} busy={busy} error={error}
                        next={next} nextIfEmpty={alone ? null : job.steps.includes('sharpen') ? next : 'Skip the repair and colorize'}
                        onUse={flow.useMarks} onBack={flow.back} />
  }
  if (step === 'protect') {
    const next = [job.steps.includes('repair') && 'repair', 'sharpen', job.steps.includes('color') && 'colorize'].filter(Boolean)
    return <DamageBrush key="faces" kind="faces" src={before} marksUrl={flow.found.faces_url} busy={busy} error={error}
                        next={sentence(next)} nextIfEmpty={sentence(next)}
                        onUse={flow.useProtect} onBack={flow.back} />
  }
  if (step === 'hole') {
    return <HoleBrush src={before} facesUrl={flow.found.faces_url} initial={job} busy={busy} error={error}
                      onUse={flow.useHole} onBack={flow.leaveHole} />
  }
  if (step === 'results') {
    const more = flow.filling ? 'Make 3 more' : job.steps.includes('color') ? 'Make 3 more in color' : null
    return <RestoreResults before={before} status={flow.status} more={more} onRemark={flow.remark} running={flow.running}
                           busy={busy} error={error}
                           onKeep={flow.keep} onMore={flow.more} onNone={flow.close} />
  }
  return null
}
