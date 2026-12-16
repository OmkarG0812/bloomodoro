import { describe, expect, it } from 'vitest'
import { seededRandom } from '../lib/random.js'
import {
  checkTaps,
  extendSequence,
  makeNumber,
  makePairsDeck,
  sameNumber,
  shuffle,
} from './rules.js'

describe('Petal Pairs', () => {
  it('has every picture exactly twice', () => {
    const deck = makePairsDeck(['lantern', 'bench', 'pond'], seededRandom(1))
    expect(deck).toHaveLength(6)
    for (const id of ['lantern', 'bench', 'pond']) {
      expect(deck.filter((card) => card.id === id)).toHaveLength(2)
    }
    expect(new Set(deck.map((card) => card.key)).size).toBe(6)
  })

  it('shuffles without losing or adding anything', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]
    const shuffled = shuffle(items, seededRandom(42))
    expect([...shuffled].sort()).toEqual(items)
    expect(shuffled).not.toEqual(items)
  })
})

describe('Sakuroo Says', () => {
  it('grows the order by one blossom from 0 to 3', () => {
    const random = seededRandom(7)
    let sequence = []
    for (let i = 0; i < 20; i += 1) sequence = extendSequence(sequence, random)
    expect(sequence).toHaveLength(20)
    expect(sequence.every((blossom) => blossom >= 0 && blossom <= 3)).toBe(true)
  })

  it('checks taps one at a time', () => {
    const sequence = [2, 0, 3]
    expect(checkTaps(sequence, [2])).toBe('more')
    expect(checkTaps(sequence, [2, 0])).toBe('more')
    expect(checkTaps(sequence, [2, 0, 3])).toBe('complete')
    expect(checkTaps(sequence, [2, 1])).toBe('wrong')
  })
})

describe('Number Bloom', () => {
  it('makes numbers of the right length that never start with 0', () => {
    const random = seededRandom(3)
    for (let length = 3; length <= 12; length += 1) {
      const number = makeNumber(length, random)
      expect(number).toMatch(new RegExp(`^[1-9][0-9]{${length - 1}}$`))
    }
  })

  it('ignores spaces and dashes in the answer', () => {
    expect(sameNumber('48 213', '48213')).toBe(true)
    expect(sameNumber('48-213', '48213')).toBe(true)
    expect(sameNumber('48231', '48213')).toBe(false)
  })
})
