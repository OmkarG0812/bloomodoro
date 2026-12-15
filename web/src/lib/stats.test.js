import { describe, expect, it } from 'vitest'
import { currentStreak, todayStats } from './stats.js'

// A fixed "now" so the tests give the same answer every day: 15 Dec 2026, 9 pm local time
const NOW = new Date(2026, 11, 15, 21, 0)

function session(daysAgo, { minutes = 25, completed = true, hour = 10 } = {}) {
  const started = new Date(2026, 11, 15 - daysAgo, hour, 0)
  return {
    started_at: started.toISOString(),
    focused_seconds: minutes * 60,
    completed,
  }
}

describe('todayStats', () => {
  it('adds up only today’s minutes and counts finished sessions', () => {
    const sessions = [
      session(0),
      session(0, { minutes: 50 }),
      session(0, { minutes: 10, completed: false }), // stopped early: minutes count, session doesn't
      session(1), // yesterday: ignored
    ]
    expect(todayStats(sessions, NOW)).toEqual({ minutes: 85, sessions: 2 })
  })

  it('is zero when nothing happened today', () => {
    expect(todayStats([session(2)], NOW)).toEqual({ minutes: 0, sessions: 0 })
  })
})

describe('currentStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(currentStreak([session(0), session(1), session(2), session(4)], NOW)).toBe(3)
  })

  it('keeps yesterday’s streak alive if today has no session yet', () => {
    expect(currentStreak([session(1), session(2)], NOW)).toBe(2)
  })

  it('breaks after a missed day', () => {
    expect(currentStreak([session(2), session(3)], NOW)).toBe(0)
  })

  it('ignores sessions that were stopped early', () => {
    expect(currentStreak([session(0, { completed: false })], NOW)).toBe(0)
  })

  it('counts several sessions on one day only once', () => {
    expect(currentStreak([session(0), session(0, { hour: 18 })], NOW)).toBe(1)
  })
})
