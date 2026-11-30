import { useSyncExternalStore } from 'react'
import { runQuietly } from './apiErrors'

/**
 * Edits shown before the server has agreed to them (app#143).
 *
 * Tagging a face used to wait for the save, then for a refetch of the whole
 * photograph, and only then let you name the next one — four people in a row
 * was four pauses. Now an edit goes on screen at once and is saved behind it:
 *
 * - Each edit carries `apply` (detail → detail as if saved), `send` (the real
 *   request) and `failure` (the sentence to show if it doesn't take).
 * - Edits to one photograph are sent one at a time, in the order made, so a
 *   slow first request can never land after a later one and overwrite it.
 *   Different photographs don't wait for each other.
 * - A failed edit is taken off by itself and reported; the ones before and
 *   after it stay.
 * - A saved edit stays applied until the detail has been fetched again
 *   (`settle`), or it would flicker back to the old value for the length of
 *   the refetch. `apply` is written to be harmless on data that already has
 *   the change.
 *
 * Module-level rather than component state on purpose: closing the lightbox
 * or moving to the next photograph must not drop a queued save.
 *
 * Display only. The change log is written by the server exactly as before.
 */

const EMPTY = []
let seq = 0
const byPath = new Map()      // path -> [{ id, apply, send, failure, sent, done }]
const running = new Set()     // paths whose queue is being worked through
const settled = new Map()     // path -> how many times its queue drained after a save
const subs = new Set()
const failSubs = new Set()

function emit() { subs.forEach(fn => fn()) }

function remove(path, id) {
  // Only ever called on an edit still in the list, so the list is there.
  const left = byPath.get(path).filter(e => e.id !== id)
  if (left.length) byPath.set(path, left)
  else byPath.delete(path)
}

async function pump(path) {
  if (running.has(path)) return
  running.add(path)
  let saved = false
  for (;;) {
    const next = (byPath.get(path) || EMPTY).find(e => !e.sent)
    if (!next) break
    next.sent = true
    try {
      // Quiet: the generic "couldn't save that photograph" toast would arrive
      // alongside the specific one below, saying the same thing worse.
      await runQuietly(next.send)
      next.done = true
      saved = true
    } catch (err) {
      remove(path, next.id)
      emit()
      failSubs.forEach(fn => fn(next.failure, err))
    }
  }
  running.delete(path)
  if (saved) {
    settled.set(path, (settled.get(path) || 0) + 1)
    emit()
  }
}

/** Show an edit now, save it in turn. Returns its id. */
export function enqueue(path, { apply, send, failure }) {
  const edit = { id: ++seq, apply, send, failure, sent: false, done: false }
  byPath.set(path, [...(byPath.get(path) || EMPTY), edit])
  emit()
  pump(path)
  return edit.id
}

/** The edits currently shown for a photograph, oldest first. Stable between changes. */
export function editsFor(path) {
  return byPath.get(path) || EMPTY
}

/** The newest saved edit's id — what a refetch starting now will include. */
export function savedUpTo(path) {
  return (byPath.get(path) || EMPTY).reduce((m, e) => (e.done ? Math.max(m, e.id) : m), 0)
}

/** A refetch has landed: drop the saved edits it now contains. */
export function settle(path, upTo) {
  const list = byPath.get(path) || EMPTY
  const left = list.filter(e => !(e.done && e.id <= upTo))
  if (left.length === list.length) return
  if (left.length) byPath.set(path, left)
  else byPath.delete(path)
  emit()
}

/** Bumped each time a photograph's queue empties after a save: time to refetch. */
export function settledCount(path) {
  return settled.get(path) || 0
}

/** True while any save anywhere hasn't come back. */
export function anyInFlight() {
  for (const list of byPath.values()) if (list.some(e => !e.done)) return true
  return false
}

export function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

/** Be told when an edit is put back. Returns the unsubscribe. */
export function onEditFailed(fn) {
  failSubs.add(fn)
  return () => failSubs.delete(fn)
}

/** The detail as it will be once every shown edit is saved. */
export function withPending(detail, edits) {
  if (!detail || !edits.length) return detail
  return edits.reduce((d, e) => e.apply(d), detail)
}

export function usePendingEdits(path) {
  return useSyncExternalStore(subscribe, () => editsFor(path))
}

export function useSettledCount(path) {
  return useSyncExternalStore(subscribe, () => settledCount(path))
}

/** Tests only. */
export function _reset() {
  byPath.clear(); running.clear(); settled.clear(); subs.clear(); failSubs.clear()
}
