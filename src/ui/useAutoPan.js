import { useEffect, useRef } from 'react'

/**
 * Drift a horizontal scroller slowly back and forth on its own, like a reel
 * being wound — Reeling in the years (LifeStages).
 *
 * Gets out of the way whenever the reader is doing something: hovering or
 * focusing inside it, scrolling it by hand (it then waits a second and
 * carries on from wherever they left it). Off when nothing overflows, when the
 * strip is off screen or the tab hidden, and entirely for anyone who has asked
 * their system for reduced motion.
 *
 * The position is kept as a float of our own: scrollLeft rounds to whole
 * pixels in some browsers, and at this speed (well under a pixel a frame) a
 * rounded value would never move at all.
 */

const SPEED = 14          // pixels per second
const PAUSE_AT_END = 2500 // ms to rest at each end before turning back
const RESUME_AFTER = 1000 // ms after the mouse leaves, or their last scroll
const TOUCH_HOLD = 4000   // a phone has no hover to tell us when they're done

export function useAutoPan(ref, active = true) {
  const state = useRef({ pos: 0, dir: 1, holdUntil: 0, visible: true })

  useEffect(() => {
    const el = ref.current
    if (!el || !active) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return

    const s = state.current
    s.pos = el.scrollLeft
    let raf = 0
    let last = 0
    let ours = -1 // the scrollLeft we last set, to tell our scrolls from theirs

    const hold = ms => { s.holdUntil = performance.now() + ms }
    // Asked every frame rather than tracked with enter/leave events: a strip
    // that appears under a resting mouse never hears it arrive or leave, and
    // a click on a lock button leaves focus inside for good — both used to
    // stop the drift until the page was reloaded.
    let wasInside = false
    const inside = () => el.matches(':hover') || !!el.querySelector(':focus-visible')
    const onScroll = () => {
      // Not one of ours: the reader moved it. Follow them, then wait.
      if (Math.abs(el.scrollLeft - ours) > 1) {
        s.pos = el.scrollLeft
        hold(RESUME_AFTER)
      }
    }

    const io = typeof IntersectionObserver === 'undefined' ? null
      : new IntersectionObserver(([e]) => { s.visible = e.isIntersecting })
    io?.observe(el)

    const tick = now => {
      raf = requestAnimationFrame(tick)
      const dt = last ? Math.min(now - last, 100) : 0
      last = now
      const max = el.scrollWidth - el.clientWidth
      const isInside = inside()
      if (wasInside && !isInside) hold(RESUME_AFTER)
      wasInside = isInside
      if (max <= 0 || isInside || !s.visible || document.hidden || now < s.holdUntil) return
      s.pos += s.dir * SPEED * dt / 1000
      if (s.pos >= max) { s.pos = max; s.dir = -1; hold(PAUSE_AT_END) }
      if (s.pos <= 0) { s.pos = 0; s.dir = 1; hold(PAUSE_AT_END) }
      el.scrollLeft = s.pos
      ours = el.scrollLeft
    }

    // A finger on a phone: no :hover to see, so a touch holds it a while.
    const onTouch = () => hold(TOUCH_HOLD)
    el.addEventListener('touchstart', onTouch, { passive: true })
    el.addEventListener('scroll', onScroll, { passive: true })
    // A moment's stillness first, so the page has settled before it moves.
    hold(RESUME_AFTER)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
      el.removeEventListener('touchstart', onTouch)
      el.removeEventListener('scroll', onScroll)
    }
  }, [ref, active])
}
