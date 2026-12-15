import { describe, expect, it } from 'vitest'
import { mixIntoMeadow } from './meadow.js'

// Turn the result into a short string like "TATTBT" to compare easily
function pattern(trees, structures) {
  return mixIntoMeadow(trees, structures)
    .map((spot) => spot.item)
    .join('')
}

describe('mixIntoMeadow', () => {
  it('spreads structures between the trees', () => {
    expect(pattern(['T', 'T', 'T', 'T'], ['A', 'B'])).toBe('TATTBT')
  })

  it('puts a single structure in the middle', () => {
    expect(pattern(['T', 'T', 'T', 'T'], ['A'])).toBe('TTATT')
  })

  it('keeps every tree and every structure, in order', () => {
    const trees = ['1', '2', '3', '4', '5', '6', '7']
    const structures = ['a', 'b', 'c']
    const result = mixIntoMeadow(trees, structures).map((spot) => spot.item)
    expect(result.filter((x) => trees.includes(x))).toEqual(trees)
    expect(result.filter((x) => structures.includes(x))).toEqual(structures)
  })

  it('works with no trees or no structures', () => {
    expect(pattern([], ['A', 'B'])).toBe('AB')
    expect(pattern(['T', 'T'], [])).toBe('TT')
  })

  it('handles more structures than trees', () => {
    const result = pattern(['T'], ['A', 'B', 'C'])
    expect(result.length).toBe(4)
    expect(result.replace(/[ABC]/g, '')).toBe('T')
  })
})
