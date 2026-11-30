import { useEffect } from 'react'
import { useToast } from './Toast'
import { anyInFlight, onEditFailed } from '../lib/pendingEdits'

/**
 * The two things the optimistic edits (lib/pendingEdits, app#143) need from
 * the page as a whole. Renders nothing; mounted once, in App.
 *
 * - An edit that didn't take says so, by name: "Couldn't tag Margaret Young —
 *   put back". It was on screen as done, so silence would be a lie.
 * - Leaving the site with saves still on their way asks first. Moving between
 *   pages inside the app is fine — the queue outlives every component.
 */
export function PendingEditToasts() {
  const { toast } = useToast()
  useEffect(() => onEditFailed(message => toast.error(message, { duration: 9000 })), [toast])
  useEffect(() => {
    const warn = e => {
      if (!anyInFlight()) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  return null
}
