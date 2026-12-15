import { describe, expect, it } from 'vitest'
import { longestStreak } from '../lib/stats.js'
import { gardenStats, nextReward, rewardCount, REWARDS, rewardsUnlockedBy } from './rewards.js'

// A session on a given local date, at 10 am
function session(id, date, { minutes = 25, completed = true, planted = true } = {}) {
  const [year, month, day] = date.split('-').map(Number)
  return {
    id,
    started_at: new Date(year, month - 1, day, 10).toISOString(),
    focused_seconds: minutes * 60,
    completed,
    planted,
  }
}

describe('longestStreak', () => {
  it('finds the longest run, not the latest one', () => {
    const sessions = [
      session(1, '2026-11-01'),
      session(2, '2026-11-02'),
      session(3, '2026-11-03'),
      session(4, '2026-11-10'),
    ]
    expect(longestStreak(sessions)).toBe(3)
  })

  it('counts a day once, however many sessions it has', () => {
    expect(longestStreak([session(1, '2026-11-01'), session(2, '2026-11-01')])).toBe(1)
  })

  it('ignores sessions that were stopped early', () => {
    const sessions = [session(1, '2026-11-01'), session(2, '2026-11-02', { completed: false })]
    expect(longestStreak(sessions)).toBe(1)
  })

  it('continues across the end of a month', () => {
    expect(longestStreak([session(1, '2026-11-30'), session(2, '2026-12-01')])).toBe(2)
  })
})

describe('garden rewards', () => {
  it('starts with nothing unlocked and the lantern next', () => {
    const stats = gardenStats([])
    expect(nextReward(stats).id).toBe('lantern')
  })

  it('the first planted tree unlocks the lantern', () => {
    const sessions = [session('a', '2026-12-01')]
    expect(rewardsUnlockedBy('a', sessions).map((reward) => reward.id)).toEqual(['lantern'])
  })

  it('a tree that was not planted does not count as a tree', () => {
    const sessions = [session('a', '2026-12-01', { planted: false })]
    expect(rewardsUnlockedBy('a', sessions)).toEqual([])
  })

  it('a third day in a row unlocks the bridge', () => {
    const sessions = [
      session('a', '2026-12-01'),
      session('b', '2026-12-02'),
      session('c', '2026-12-03'),
    ]
    expect(rewardsUnlockedBy('c', sessions).map((reward) => reward.id)).toEqual(['bridge'])
  })

  it('writes progress for the student', () => {
    const stats = { trees: 3, hours: 2.46, streak: 1 }
    const bench = REWARDS.find((reward) => reward.id === 'bench')
    const pond = REWARDS.find((reward) => reward.id === 'pond')
    expect(rewardCount(bench, stats)).toBe('3 / 5 trees')
    expect(rewardCount(pond, stats)).toBe('2.4 / 5 h')
  })
})
