import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

const mockCan = vi.fn(() => true)
vi.mock('../../../src/contexts/MeContext', () => ({ useCan: () => mockCan() }))

const { DetailAudio } = await import('../../../src/ui/DetailAudio')

const VTT = 'WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.000\nFirst line\n\n2\n00:00:02.000 --> 00:00:05.000\nSecond line\n'

const setup = (props = {}) =>
  render(<DetailAudio src="/api/media/heritage/p/interview/a.WAV?v=1" poster="/card.jpg"
                      subtitleUrl="/api/media/vtt/heritage/p/interview/a.WAV" {...props} />)

const audio = () => document.querySelector('audio')
const realPlay = HTMLMediaElement.prototype.play

beforeEach(() => {
  mockCan.mockReturnValue(true)
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve())
  globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, text: () => Promise.resolve(VTT) }))
  Element.prototype.scrollTo = vi.fn()
})
afterEach(() => { HTMLMediaElement.prototype.play = realPlay })

describe('DetailAudio', () => {
  it('plays the recording with the title card above it', () => {
    setup()
    expect(audio()).toHaveAttribute('src', '/api/media/heritage/p/interview/a.WAV?v=1')
    expect(document.querySelector('img')).toHaveAttribute('src', '/card.jpg')
  })

  it('lays the transcript out line by line with times', async () => {
    setup()
    expect(await screen.findByRole('button', { name: /0:00\s*First line/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /0:02\s*Second line/ })).toBeInTheDocument()
  })

  it('lights the line being spoken', async () => {
    setup()
    const second = await screen.findByRole('button', { name: /Second line/ })
    Object.defineProperty(audio(), 'currentTime', { value: 3, configurable: true })
    fireEvent.timeUpdate(audio())
    await waitFor(() => expect(second.style.color).toBe('rgb(255, 255, 255)'))
  })

  it('jumps to a line when it is clicked', async () => {
    setup()
    fireEvent.click(await screen.findByRole('button', { name: /Second line/ }))
    expect(audio().currentTime).toBe(2)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
  })

  it('says so when the recording will not play', () => {
    setup()
    fireEvent.error(audio())
    expect(screen.getByRole('alert')).toHaveTextContent(/won.t play/)
  })

  it('has no transcript when there is none', () => {
    setup({ subtitleUrl: null })
    expect(globalThis.fetch).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('Transcript')).toBeNull()
  })

  it('offers only the card to someone who may not play recordings', () => {
    mockCan.mockReturnValue(false)
    setup()
    expect(audio()).toBeNull()
    expect(screen.getByRole('note')).toHaveTextContent(/aren.t open to you/)
  })
})
