import { describe, expect, it } from 'vitest'
import { grow, pickHole } from '../../../src/lib/pickHole'

const W = 80
const H = 60
/** A gray photo with a red hole wherever HOLE(x, y) says so. */
function photo(hole) {
  const data = new Uint8ClampedArray(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    data.set(hole(i % W, Math.floor(i / W)) ? [210, 50, 45, 255] : [150, 150, 150, 255], i * 4)
  }
  return { data, width: W, height: H }
}
const at = (map, x, y) => map[y * W + x]

describe('pickHole', () => {
  const corner = (x, y) => x < 30 && y > 30

  it('finds all of the hole and a little past its edge, and nothing else', () => {
    const hole = pickHole(photo(corner), 5, 55)
    expect(at(hole, 0, 59)).toBe(1)
    expect(at(hole, 29, 31)).toBe(1)
    expect(at(hole, 32, 45)).toBe(1)
    expect(at(hole, 34, 45)).toBe(0)
    expect(at(hole, 10, 26)).toBe(0)
    expect(at(hole, 70, 5)).toBe(0)
  })

  it('only takes the hole that was clicked', () => {
    const hole = pickHole(photo((x, y) => corner(x, y) || (x > 60 && y < 15)), 79, 0)
    expect(at(hole, 75, 5)).toBe(1)
    expect(at(hole, 5, 55)).toBe(0)
  })

  it('includes specks inside it', () => {
    const hole = pickHole(photo((x, y) => corner(x, y) && !(x === 12 && y === 45)), 5, 55)
    expect(at(hole, 12, 45)).toBe(1)
  })

  it('refuses when it would be most of the photo', () => {
    expect(pickHole(photo((x, y) => x < 5 && y < 5), 40, 40)).toBeNull()
  })
})

describe('grow', () => {
  it('reaches the same distance every way, and stops at the edges', () => {
    const map = new Uint8Array(W * H)
    map[10 * W + 10] = 1
    map[0] = 1
    const big = grow(map, W, H, 2)
    expect(big.reduce((a, b) => a + b)).toBe(25 + 9)
    expect([at(big, 8, 8), at(big, 12, 12), at(big, 13, 10), at(big, 2, 2), at(big, 3, 0), at(big, W - 1, 0)]).toEqual([1, 1, 0, 1, 0, 0])
  })

  it('copes with reaching further than the picture is wide', () => {
    expect([...grow(new Uint8Array([0, 1, 0, 0]), 2, 2, 5)]).toEqual([1, 1, 1, 1])
  })
})
