import { describe, it, expect } from 'vitest'
import { LEVEL, addTurn, fitScale, splitTurn, tiltedSize, trimRect, trimmedSize } from '../../../src/lib/turnPhoto'

describe('splitTurn', () => {
  it.each([
    [0, 0, 0], [90, 90, 0], [-90, 270, 0], [360, 0, 0], [5, 0, 5], [-5, 0, -5],
    [95, 90, 5], [85, 90, -5], [46, 90, -44], [-100, 270, -10], [183.3, 180, 3.3],
  ])('%d° is %d and a tilt of %d', (angle, quarter, tilt) => {
    const got = splitTurn(angle)
    expect(got.quarter + 0).toBe(quarter)
    expect(got.tilt + 0).toBe(tilt)
  })
})

describe('addTurn', () => {
  it('adds up small steps exactly', () => {
    let t = LEVEL
    for (let i = 0; i < 3; i++) t = addTurn(t, 0.1)
    expect(t).toEqual({ quarter: 0, tilt: 0.3 })
  })

  it('rolls into the next quarter past 45°', () => {
    expect(addTurn({ quarter: 0, tilt: 40 }, 10)).toEqual({ quarter: 90, tilt: -40 })
  })

  it('keeps the tilt when a quarter is added', () => {
    expect(addTurn({ quarter: 270, tilt: 3 }, 90)).toEqual({ quarter: 0, tilt: 3 })
  })

  it('comes back to level', () => {
    expect(addTurn(addTurn(LEVEL, 10), -10)).toEqual(LEVEL)
  })
})

/** Is every corner of the kept rectangle inside the tilted photograph? */
function inside(w, h, tilt, keep) {
  const r = (tilt * Math.PI) / 180
  return [[1, 1], [1, -1]].every(([sx, sy]) => {
    const [x, y] = [(sx * keep.w) / 2, (sy * keep.h) / 2]
    const u = x * Math.cos(r) + y * Math.sin(r)
    const v = -x * Math.sin(r) + y * Math.cos(r)
    return Math.abs(u) <= w / 2 + 1e-6 && Math.abs(v) <= h / 2 + 1e-6
  })
}

describe('trimming a tilt', () => {
  it.each([
    [1000, 800, 1], [1000, 800, -5], [800, 1000, 10], [1000, 800, 45], [800, 1000, -45],
    [3000, 400, 20], [400, 3000, 20], [500, 500, 30],
  ])('%dx%d by %d° leaves no empty corner', (w, h, tilt) => {
    const keep = trimmedSize(w, h, tilt)
    expect(inside(w, h, tilt, keep)).toBe(true)
    // ...and is as big as it can be: a little larger would stick out.
    expect(inside(w, h, tilt, { w: keep.w * 1.01, h: keep.h * 1.01 })).toBe(false)
  })

  it('takes nothing from a level photo', () => {
    expect(trimmedSize(1000, 800, 0)).toEqual({ w: 1000, h: 800 })
  })

  it('asks for a rectangle in the middle of the tilted picture', () => {
    const all = tiltedSize(1000, 800, 5)
    const rect = trimRect(1000, 800, 5)
    expect(rect.angle).toBe(5)
    expect(rect.x + rect.w).toBeLessThan(all.w - rect.x + 2)
    expect(rect.y + rect.h).toBeLessThan(all.h - rect.y + 2)
  })
})

it('fitScale shrinks only while turned', () => {
  expect(fitScale(0)).toBe(1)
  expect(fitScale(-10)).toBeLessThan(1)
})
