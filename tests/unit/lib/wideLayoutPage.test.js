import { describe, expect, it } from 'vitest'
import { wideLayoutPage } from '../../../src/lib/wideLayoutPage'

describe('wideLayoutPage', () => {
  it('names the gallery, with or without a photo open', () => {
    expect(wideLayoutPage('/')).toBe('gallery')
    expect(wideLayoutPage('/photo/2024/01/a.jpg')).toBe('gallery')
  })

  it('names favorites as one page, whoever\'s and with a photo open', () => {
    expect(wideLayoutPage('/favorites')).toBe('favorites')
    expect(wideLayoutPage('/favorites/by/42')).toBe('favorites')
    expect(wideLayoutPage('/favorites/photo/2024/01/a.jpg')).toBe('favorites')
  })

  it('names one album or one person, the same across their sub-pages', () => {
    expect(wideLayoutPage('/albums/abc')).toBe('albums/abc')
    expect(wideLayoutPage('/albums/abc/photo/2024/01/a.jpg')).toBe('albums/abc')
    expect(wideLayoutPage('/people/42')).toBe('people/42')
    expect(wideLayoutPage('/people/42/ancestry')).toBe('people/42')
  })

  it('leaves every other page alone, the lists included', () => {
    expect(wideLayoutPage('/albums')).toBeNull()
    expect(wideLayoutPage('/people')).toBeNull()
    expect(wideLayoutPage('/places')).toBeNull()
  })
})
