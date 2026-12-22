import { describe, expect, it } from 'vitest'
import { seededRandom } from '../lib/random.js'
import { NICKNAME_MAX, nicknameProblem, suggestNickname } from './nickname.js'

describe('nicknames', () => {
  it('accepts normal nicknames, in any language', () => {
    expect(nicknameProblem('SleepyKoi42', 'Omkar Gopale')).toBe('')
    expect(nicknameProblem('  Moss Owl  ', 'Omkar Gopale')).toBe('') // spaces at the ends are trimmed
    expect(nicknameProblem('चमकता तारा', 'Omkar Gopale')).toBe('')
    expect(nicknameProblem('Koi 🌸🌸', '')).toBe('')
  })

  it('checks the length the way the database does', () => {
    expect(nicknameProblem('Al')).toMatch(/at least 3/)
    expect(nicknameProblem('a'.repeat(NICKNAME_MAX))).toBe('')
    expect(nicknameProblem('a'.repeat(NICKNAME_MAX + 1))).toMatch(/20 characters or fewer/)
    expect(nicknameProblem('🌸🌸🌸')).toBe('') // three characters, even though JavaScript counts 6
  })

  it('stops the real name being used by mistake', () => {
    expect(nicknameProblem('Omkar', 'Omkar Gopale')).toMatch(/real name/)
    expect(nicknameProblem('omkar_g99', 'Omkar Gopale')).toMatch(/real name/)
    expect(nicknameProblem('GOPALE fan', 'Omkar Gopale')).toMatch(/real name/)
    expect(nicknameProblem('Om Koi', 'Omkar Gopale')).toBe('') // a short piece isn't a name
  })

  it('rejects invisible control characters', () => {
    expect(nicknameProblem('Koi\u0007Owl')).toMatch(/letters, numbers/)
  })

  it('suggests nicknames that pass the rules', () => {
    const random = seededRandom(7)
    for (let i = 0; i < 200; i += 1) {
      const name = suggestNickname(random)
      expect(name).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+\d\d$/)
      expect(nicknameProblem(name, 'Omkar Gopale')).toBe('')
    }
  })
})
