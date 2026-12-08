import { describe, expect, it } from 'vitest'
import { parseVtt, stamp } from '../../../src/lib/vtt'

describe('parseVtt', () => {
  it('reads timed cues from WebVTT', () => {
    const text = 'WEBVTT\n\n1\n00:00:01.500 --> 00:00:04.000\nHello there\nsecond line\n\n2\n01:02:03.000 --> 01:02:05.250\nLater'
    expect(parseVtt(text)).toEqual([
      { start: 1.5, end: 4, text: 'Hello there second line' },
      { start: 3723, end: 3725.25, text: 'Later' },
    ])
  })

  it('accepts SRT commas and Windows line endings', () => {
    expect(parseVtt('1\r\n00:00:02,000 --> 00:00:03,000\r\nHi\r\n')).toEqual([{ start: 2, end: 3, text: 'Hi' }])
  })

  it('skips blocks with no timing or no words', () => {
    expect(parseVtt('WEBVTT\n\nNOTE x\n\n00:00:01.000 --> 00:00:02.000\n')).toEqual([])
  })
})

describe('stamp', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(stamp(65.9)).toBe('1:05')
  })

  it('shows hours from an hour on', () => {
    expect(stamp(3725)).toBe('1:02:05')
  })
})
