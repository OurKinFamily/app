import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { DamageBrush } from '../../../src/ui/DamageBrush'
import { HoleBrush } from '../../../src/ui/HoleBrush'
import { HoldButton } from '../../../src/ui/HoldButton'
import { RestoreDialog } from '../../../src/ui/RestoreDialog'
import { RestoreResults } from '../../../src/ui/RestoreResults'
import { VersionSwitch } from '../../../src/ui/VersionSwitch'

describe('RestoreDialog', () => {
  const open = (over = {}) => {
    const onChoose = vi.fn()
    render(<RestoreDialog initial={{ steps: ['repair', 'color'], colors: '1951' }} onChoose={onChoose} onClose={() => {}} {...over} />)
    return onChoose
  }

  it('gives the steps in the order they are done, however they were ticked', () => {
    const onChoose = open()
    fireEvent.click(screen.getByRole('checkbox', { name: /^Repair/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /^Sharpen/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /^Repair/ }))
    fireEvent.submit(document.getElementById('restore-choices'))
    expect(onChoose).toHaveBeenCalledWith({ steps: ['repair', 'sharpen', 'color'], colors: '1951' })
  })

  it('won’t sharpen a large scan, and says why', () => {
    open({ tooLarge: true })
    expect(screen.getByRole('checkbox', { name: /^Sharpen/ })).toBeDisabled()
    expect(screen.getByText(/would make it softer/)).toBeInTheDocument()
  })

  it('needs something to do', () => {
    open({ initial: { steps: ['color'], colors: '' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /^Colorize/ }))
    expect(screen.getByRole('button', { name: 'Colorize' })).toBeDisabled()
  })
})

describe('DamageBrush', () => {
  const props = { src: '/p', marksUrl: '/m', next: 'Go on', onUse: () => {}, onBack: () => {} }

  it('can erase damage', () => {
    render(<DamageBrush kind="damage" {...props} />)
    expect(screen.getByRole('button', { name: 'Erase marks' })).toBeInTheDocument()
  })

  it('can’t uncover a face', () => {
    render(<DamageBrush kind="faces" {...props} />)
    expect(screen.queryByRole('button', { name: /Erase/ })).toBeNull()
  })
})

describe('HoleBrush', () => {
  it('needs something marked, and says what it is for', () => {
    render(<HoleBrush src="/p" facesUrl="/f" initial={{ text: 'his shoulder' }} onUse={() => {}} onBack={() => {}} />)
    expect(screen.getByLabelText('What belongs there')).toHaveValue('his shoulder')
    expect(screen.getByRole('button', { name: 'Fill it, three versions' })).toBeDisabled()
    expect(screen.getByText(/Faces can’t be marked/)).toBeInTheDocument()
  })
})

describe('HoldButton', () => {
  it('is held by the H key, but not while typing one', () => {
    const onHold = vi.fn()
    render(<><input aria-label="words" /><HoldButton held={false} onHold={onHold}>Hold</HoldButton></>)
    fireEvent.keyDown(screen.getByLabelText('words'), { key: 'h' })
    expect(onHold).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'h' })
    expect(onHold).toHaveBeenCalledWith(true)
  })
})

describe('RestoreResults', () => {
  it('says a filled part is a guess', () => {
    const filled = { state: 'done', stage: '', error: null, tones: null, versions: [{ name: 'filled1', url: '/1' }] }
    render(<RestoreResults before="/b" status={filled} more="Make 3 more" onKeep={() => {}} onRemark={() => {}} />)
    expect(screen.getByRole('status')).toHaveTextContent('Version 1 — nothing is saved until you keep one. The filled part is the AI’s guess.')
    expect(screen.getByRole('button', { name: 'Change the marks' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make 3 more' })).toBeInTheDocument()
  })

  const tones = { 50: [0, 255], 75: [0, 200] }
  const status = { state: 'done', stage: '', error: null, tones, versions: [
    { name: 'repaired', url: '/r' }, { name: 'sharpened', url: '/s' }, { name: 'color1', url: '/c' },
  ] }

  it('offers contrast only where it does something, and keeps what was chosen', () => {
    const onKeep = vi.fn()
    render(<RestoreResults before="/b" status={status} more="Make 3 more in color" onKeep={onKeep} />)
    expect(screen.queryByLabelText('Contrast')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Color 1' }))
    expect(screen.getByRole('status')).toHaveTextContent('also keeps the repaired one, the sharpened one and your original')
    fireEvent.change(screen.getByLabelText('Contrast'), { target: { value: '75' } })
    fireEvent.click(screen.getByRole('button', { name: 'Keep this one' }))
    expect(onKeep).toHaveBeenCalledWith('color1', 75)
  })
})

describe('VersionSwitch', () => {
  const versions = showing => ({ showing, choices: [{ name: 'original' }, { name: 'color' }, ...(showing === 'edited' ? [{ name: 'edited' }] : [])] })

  it('only looks, until asked to show it everywhere', () => {
    const onView = vi.fn()
    const onUse = vi.fn()
    render(<VersionSwitch versions={versions('color')} viewing="color" onView={onView} onUse={onUse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Original' }))
    expect(onView).toHaveBeenCalledWith('original')
    expect(onUse).not.toHaveBeenCalled()
  })

  it('asks first when later edits would be lost', () => {
    const onUse = vi.fn().mockResolvedValue()
    render(<VersionSwitch versions={versions('edited')} viewing="color" onView={() => {}} onUse={onUse} />)
    fireEvent.click(screen.getByText('Show this one everywhere'))
    expect(onUse).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Show it anyway'))
    expect(onUse).toHaveBeenCalledWith('color')
  })

  it('doesn’t offer it to someone who can’t change photos', () => {
    render(<VersionSwitch versions={versions('color')} viewing="original" onView={() => {}} />)
    expect(screen.queryByText('Show this one everywhere')).toBeNull()
  })
})
