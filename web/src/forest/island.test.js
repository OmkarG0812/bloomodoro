import { describe, expect, it } from 'vitest'
import {
  autoSpot,
  cellKey,
  islandCells,
  MIN_FREE,
  radiusFor,
  START_RADIUS,
  toGrid,
  toScreen,
} from './island.js'

describe('screen and grid', () => {
  it('turns every plot into a spot on screen and back', () => {
    for (let x = -6; x <= 6; x += 1) {
      for (let y = -6; y <= 6; y += 1) {
        const { left, top } = toScreen(x, y)
        expect(toGrid(left, top)).toEqual({ x, y })
        // a point a little away from the centre still belongs to the same plot
        expect(toGrid(left + 20, top - 8)).toEqual({ x, y })
      }
    }
  })
})

describe('the island', () => {
  it('starts with room to plant', () => {
    const cells = islandCells(START_RADIUS)
    expect(cells.length).toBeGreaterThanOrEqual(15)
    expect(cells).toContainEqual({ x: 0, y: 0 })
  })

  it('never has holes in the middle', () => {
    for (let radius = START_RADIUS; radius < 12; radius += 1) {
      const keys = new Set(islandCells(radius).map((c) => cellKey(c.x, c.y)))
      for (let x = -8; x <= 8; x += 1) {
        for (let y = -8; y <= 8; y += 1) {
          if (x * x + y * y <= (radius - 0.5) ** 2) expect(keys.has(cellKey(x, y))).toBe(true)
        }
      }
    }
  })

  it('only grows: a bigger island keeps every plot of the smaller one', () => {
    const small = islandCells(START_RADIUS + 2).map((c) => cellKey(c.x, c.y))
    const big = new Set(islandCells(START_RADIUS + 3).map((c) => cellKey(c.x, c.y)))
    expect(small.every((key) => big.has(key))).toBe(true)
  })

  it('grows when free spots run out, and never shrinks', () => {
    const taken = new Set()
    let radius = radiusFor(taken)
    let grew = 0
    for (let tree = 0; tree < 150; tree += 1) {
      const cells = islandCells(radius)
      const spot = autoSpot(cells, taken)
      expect(spot).not.toBeNull()
      taken.add(cellKey(spot.x, spot.y))
      const next = radiusFor(taken)
      expect(next).toBeGreaterThanOrEqual(radius)
      if (next > radius) grew += 1
      radius = next
      const free = islandCells(radius).filter((c) => !taken.has(cellKey(c.x, c.y)))
      expect(free.length).toBeGreaterThanOrEqual(MIN_FREE)
    }
    expect(grew).toBeGreaterThan(3)
  })

  it('keeps every planted thing on land when things are moved around', () => {
    // Fill the starting island until it grows, then keep moving trees
    // from the middle out to the new coast and back again
    const taken = new Set()
    while (radiusFor(taken) === START_RADIUS) {
      const spot = autoSpot(islandCells(START_RADIUS), taken)
      taken.add(cellKey(spot.x, spot.y))
    }
    const radius = radiusFor(taken)
    for (let move = 0; move < 40; move += 1) {
      const cells = islandCells(radiusFor(taken))
      const coast = cells.filter((c) => !taken.has(cellKey(c.x, c.y))).at(-1)
      const middle = [...taken][move % taken.size]
      taken.delete(middle)
      taken.add(cellKey(coast.x, coast.y))
      const after = radiusFor(taken)
      expect(after).toBeGreaterThanOrEqual(radius)
      const land = new Set(islandCells(after).map((c) => cellKey(c.x, c.y)))
      for (const key of taken) expect(land.has(key)).toBe(true)
    }
  })

  it('shrank back under the old rule, leaving a tree in the sea', () => {
    // The bug this rule fixes: 16 trees fill the middle (4 free, so it grows),
    // then one moves to the outer ring. 5 free in the middle again.
    const middle = islandCells(START_RADIUS)
    const taken = new Set(middle.slice(0, middle.length - MIN_FREE + 1).map((c) => cellKey(c.x, c.y)))
    const grown = radiusFor(taken)
    expect(grown).toBeGreaterThan(START_RADIUS)
    const outer = islandCells(grown).find((c) => !middle.some((m) => m.x === c.x && m.y === c.y))
    taken.delete([...taken][0])
    taken.add(cellKey(outer.x, outer.y))
    expect(radiusFor(taken)).toBe(grown)
  })
})
