import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { RotateEditor } from '../../../src/ui/RotateEditor'

const SIZE = { width: 1000, height: 800 }

beforeEach(() => {
  global.ResizeObserver = class { observe() {} disconnect() {} }
})
afterEach(cleanup)

function setup(over = {}) {
  const props = { src: '/a.jpg', size: SIZE, canTilt: true, busy: false, onApply: vi.fn(), onCancel: vi.fn(), ...over }
  const view = render(<RotateEditor {...props} />)
  const img = view.container.querySelector('img')
  Object.defineProperty(img, 'naturalWidth', { value: 1000 })
  Object.defineProperty(img, 'naturalHeight', { value: 800 })
  fireEvent.load(img)
  return props
}
const press = name => fireEvent.click(screen.getByRole('button', { name }))
const angle = () => screen.getByLabelText('Angle').textContent

describe('RotateEditor', () => {
  it('turns by quarters and by degrees, and saves the total once', async () => {
    const { onApply } = setup()
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
    press('Rotate 90° right'); press('Rotate 5° right'); press('Rotate 1° left')
    expect(angle()).toBe('+94°')
    expect(onApply).not.toHaveBeenCalled()
    await act(async () => press('Apply'))
    expect(onApply).toHaveBeenCalledExactlyOnceWith({ angle: 94, ...SIZE })
  })

  it('reads a left turn as minus, and resets', () => {
    setup()
    press('Rotate 90° left')
    expect(angle()).toBe('−90°')
    press('Reset')
    expect(angle()).toBe('0°')
  })

  it('slides freely, and says the edges will go', () => {
    setup()
    fireEvent.change(screen.getByLabelText('Tilt'), { target: { value: '-2.3' } })
    expect(angle()).toBe('−2.3°')
    expect(screen.getByText(/edges will be trimmed/)).toBeInTheDocument()
  })

  it('offers only quarter turns to someone who may not crop', () => {
    setup({ canTilt: false })
    expect(screen.queryByLabelText('Tilt')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Rotate 5° right' })).toBeNull()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(angle()).toBe('0°')
  })

  it('nudges with the arrow keys and backs out with Escape', () => {
    const { onCancel } = setup()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(angle()).toBe('+1°')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalled()
  })

  it('keeps only the tilt to do when the quarter was saved', async () => {
    setup({ onApply: vi.fn().mockRejectedValue(Object.assign(new Error('500'), { turned: 90 })) })
    press('Rotate 90° right'); press('Rotate 5° right')
    await act(async () => press('Apply'))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(angle()).toBe('+5°')
  })
})
