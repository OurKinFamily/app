import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { ToastProvider } from '../../../src/components/Toast'
import { PendingEditToasts } from '../../../src/components/PendingEditToasts'
import { enqueue, _reset } from '../../../src/lib/pendingEdits'

/**
 * An optimistic edit was on screen as done. If it didn't take, the reader
 * hears so by name; if they try to leave mid-save, the browser asks first.
 */
describe('PendingEditToasts', () => {
  beforeEach(() => _reset())

  function setup() {
    return render(<ToastProvider><PendingEditToasts /></ToastProvider>)
  }

  function queue(send) {
    enqueue('a.jpg', { apply: d => d, send, failure: "Couldn't tag Margaret Young — put back" })
  }

  function leave() {
    const e = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(e)
    return e
  }

  it('says which edit was put back', async () => {
    setup()
    await act(async () => { queue(() => Promise.reject(new Error('500'))) })
    expect(await screen.findByText("Couldn't tag Margaret Young — put back")).toBeInTheDocument()
  })

  it('asks before leaving while a save is on its way', () => {
    setup()
    act(() => { queue(() => new Promise(() => {})) })
    expect(leave().defaultPrevented).toBe(true)
  })

  it('lets the reader leave when nothing is waiting', () => {
    setup()
    expect(leave().defaultPrevented).toBe(false)
  })

  it('stops asking once it is gone', () => {
    const { unmount } = setup()
    act(() => { queue(() => new Promise(() => {})) })
    unmount()
    expect(leave().defaultPrevented).toBe(false)
  })
})
