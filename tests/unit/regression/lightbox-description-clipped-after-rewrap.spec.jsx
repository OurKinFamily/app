import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DescriptionField } from '../../../src/ui/DescriptionField'

/**
 * A long description in the lightbox sometimes lost its last line.
 *
 * The box grew to fit the text once, when the text changed. When the panel
 * then got narrower — its scrollbar arriving, or the width settling after the
 * photograph opened — the text rewrapped onto another line, the box kept its
 * old height, and overflow:hidden clipped what no longer fit.
 */
function setupObserver() {
  const observers = []
  global.ResizeObserver = class {
    constructor(cb) { this.cb = cb; this.disconnect = vi.fn(); observers.push(this) }
    observe() {}
  }
  return observers
}

function setupBox(el, { width, scrollHeight }) {
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => width.value })
  Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight.value })
}

describe('the lightbox description', () => {
  let saved
  beforeEach(() => { saved = global.ResizeObserver })
  afterEach(() => { global.ResizeObserver = saved })

  it('grows again when the panel narrows and the text rewraps', () => {
    const observers = setupObserver()
    render(<DescriptionField value="A long caption" onSave={() => {}} />)
    const box = screen.getByPlaceholderText('Add a description')
    const width = { value: 300 }
    const scrollHeight = { value: 60 }
    setupBox(box, { width, scrollHeight })

    width.value = 285
    scrollHeight.value = 80
    observers.at(-1).cb()

    // regression(2026-12-07): height was measured only on text change, so a
    // narrower panel rewrapped the caption and clipped its last line.
    expect(box.style.height).toBe('80px')
  })

  it('does not re-measure when only the height changed', () => {
    const observers = setupObserver()
    render(<DescriptionField value="A long caption" onSave={() => {}} />)
    const box = screen.getByPlaceholderText('Add a description')
    const width = { value: 0 }
    const scrollHeight = { value: 999 }
    setupBox(box, { width, scrollHeight })
    box.style.height = '40px'

    observers.at(-1).cb()

    expect(box.style.height).toBe('40px')
  })

  it('still fits the text where ResizeObserver is missing', () => {
    delete global.ResizeObserver
    render(<DescriptionField value="Short" onSave={() => {}} />)
    expect(screen.getByPlaceholderText('Add a description')).toBeInTheDocument()
  })
})
