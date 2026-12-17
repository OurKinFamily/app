import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CropOverlay } from '../../../src/ui/CropOverlay'

const FULL = { x1: 0.1, y1: 0.1, x2: 0.9, y2: 0.9 }

function setup(over = {}) {
  const props = {
    box: FULL, imageRect: { left: 0, top: 0, width: 400, height: 300 },
    onChange: vi.fn(), onApply: vi.fn(), onCancel: vi.fn(), ...over,
  }
  const toolbar = vi.fn()
  const view = render(
    <>
      <button onClick={toolbar}>Open crop</button>
      <input aria-label="Caption" />
      <CropOverlay {...props} />
    </>,
  )
  return { ...props, ...view, toolbar }
}
// False when the key was taken, so the browser won't also press the button.
const enter = (target = document.body, more) => fireEvent.keyDown(target, { key: 'Enter', ...more })

describe('CropOverlay', () => {
  describe('pressing Enter', () => {
    it('accepts the crop', () => {
      const s = setup()
      enter()
      expect(s.onApply).toHaveBeenCalledTimes(1)
    })

    it('accepts it rather than pressing the toolbar button that still has the focus', () => {
      const s = setup()
      expect(enter(screen.getByText('Open crop'))).toBe(false)
      expect(s.onApply).toHaveBeenCalledTimes(1)
    })

    it('counts a held-down key once', () => {
      const s = setup()
      enter()
      enter(document.body, { repeat: true })
      expect(s.onApply).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['it is already being saved', { busy: true }],
      ['the rectangle is too small', { box: { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5 } }],
    ])('does nothing while %s', (_, over) => {
      const s = setup(over)
      enter()
      expect(s.onApply).not.toHaveBeenCalled()
    })

    it('leaves Cancel and text fields their own Enter', () => {
      const s = setup()
      expect(enter(screen.getByText('Cancel'))).toBe(true)
      expect(enter(screen.getByLabelText('Caption'))).toBe(true)
      expect(s.onApply).not.toHaveBeenCalled()
    })

    it('ignores other keys, and stops once the crop is closed', () => {
      const s = setup()
      fireEvent.keyDown(document.body, { key: 'a' })
      s.unmount()
      enter()
      expect(s.onApply).not.toHaveBeenCalled()
    })
  })
})
