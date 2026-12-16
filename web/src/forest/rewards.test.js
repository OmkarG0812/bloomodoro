import { describe, expect, it } from 'vitest'
import { longestStreak } from '../lib/stats.js'
import {
  BLURT_WORTH,
  gardenStats,
  nextReward,
  rewardCount,
  rewardGoal,
  REWARDS,
  rewardsUnlockedBy,
  rewardsUnlockedByChange,
} from './rewards.js'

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

describe('rewards for tasks, recall and games', () => {
  const none = gardenStats([], { tasks: 0, reviews: 0, blurts: 0, games: 0 })

  it('the first finished task grows a flower bed', () => {
    const stats = { ...none, tasks: 1 }
    expect(rewardsUnlockedByChange(stats, 'tasks', 1).map((reward) => reward.id)).toEqual([
      'flowerbed',
    ])
  })

  it('counts a blurt as several flashcard reviews', () => {
    const stats = gardenStats([], { reviews: 3, blurts: 2 })
    expect(stats.recall).toBe(3 + 2 * BLURT_WORTH)
  })

  it('a blurt that reaches 25 reviews brings the owl', () => {
    const stats = gardenStats([], { reviews: 20, blurts: 1 })
    expect(rewardsUnlockedByChange(stats, 'recall', BLURT_WORTH).map((reward) => reward.id)).toEqual(
      ['owl'],
    )
  })

  it('the third game puts up the swing, the fourth gives nothing new', () => {
    expect(rewardsUnlockedByChange({ ...none, games: 3 }, 'games', 1).map((r) => r.id)).toEqual([
      'swing',
    ])
    expect(rewardsUnlockedByChange({ ...none, games: 4 }, 'games', 1)).toEqual([])
  })

  it('every reward has a picture-friendly id, a goal and a count', () => {
    expect(new Set(REWARDS.map((reward) => reward.id)).size).toBe(16)
    for (const reward of REWARDS) {
      expect(rewardGoal(reward)).not.toBe('')
      expect(rewardCount(reward, none)).toMatch(/^0 \/ /)
    }
  })

  it('suggests the flower bed after the first tree', () => {
    expect(nextReward({ ...none, trees: 1 }).id).toBe('flowerbed')
  })
})
