import { describe, expect, it } from 'vitest'
import { seededRandom } from './random.js'

describe('seededRandom', () => {
  it('gives the same numbers for the same seed (so a tree always looks the same)', () => {
    const a = seededRandom(12345)
    const b = seededRandom(12345)
    const first = [a(), a(), a()]
    expect([b(), b(), b()]).toEqual(first)
  })

  it('gives different numbers for different seeds', () => {
    expect(seededRandom(1)()).not.toBe(seededRandom(2)())
  })

  it('stays between 0 and 1', () => {
    const random = seededRandom(987654321)
    for (let i = 0; i < 1000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})
