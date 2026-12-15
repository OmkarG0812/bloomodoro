import { longestStreak } from '../lib/stats.js'

// Garden rewards: structures that appear in the Study Forest once the
// student reaches a milestone. Each one checks one number:
//   trees  → trees planted (all time)
//   hours  → hours focused (all time)
//   streak → longest run of study days in a row
export const REWARDS = [
  { id: 'lantern', name: 'Stone lantern', measure: 'trees', target: 1 },
  { id: 'bench', name: 'Garden bench', measure: 'trees', target: 5 },
  { id: 'bridge', name: 'Red bridge', measure: 'streak', target: 3 },
  { id: 'pond', name: 'Koi pond', measure: 'hours', target: 5 },
  { id: 'torii', name: 'Torii gate', measure: 'trees', target: 15 },
  { id: 'teahouse', name: 'Tea house', measure: 'streak', target: 7 },
  { id: 'pagoda', name: 'Pagoda', measure: 'hours', target: 25 },
  { id: 'statue', name: 'Sakuroo statue', measure: 'trees', target: 50 },
]

// sessions: every focus session with started_at, focused_seconds, completed, planted
export function gardenStats(sessions) {
  const seconds = sessions.reduce((sum, session) => sum + session.focused_seconds, 0)
  return {
    trees: sessions.filter((session) => session.planted).length,
    hours: seconds / 3600,
    streak: longestStreak(sessions),
  }
}

export function isUnlocked(reward, stats) {
  return stats[reward.measure] >= reward.target
}

// How far along the student is, from 0 to 1, for the progress bar
export function rewardProgress(reward, stats) {
  return Math.min(stats[reward.measure] / reward.target, 1)
}

// The goal written out for the student, e.g. "Plant 5 trees"
export function rewardGoal(reward) {
  const { measure, target } = reward
  if (measure === 'trees') return target === 1 ? 'Plant your first tree' : `Plant ${target} trees`
  if (measure === 'hours') return `Focus for ${target} hours in total`
  return `Study ${target} days in a row`
}

// e.g. "3 / 5 trees" or "2.5 / 25 h"
export function rewardCount(reward, stats) {
  const have = stats[reward.measure]
  if (reward.measure === 'hours') {
    const rounded = Math.floor(Math.min(have, reward.target) * 10) / 10
    return `${rounded} / ${reward.target} h`
  }
  const unit = reward.measure === 'trees' ? 'trees' : 'days'
  return `${Math.min(have, reward.target)} / ${reward.target} ${unit}`
}

// The first locked reward, to show "next up" on the Home page
export function nextReward(stats) {
  return REWARDS.find((reward) => !isUnlocked(reward, stats)) ?? null
}

// Rewards that `sessionId` unlocked: compare the garden with and without it
export function rewardsUnlockedBy(sessionId, sessions) {
  const before = gardenStats(sessions.filter((session) => session.id !== sessionId))
  const after = gardenStats(sessions)
  return REWARDS.filter((reward) => isUnlocked(reward, after) && !isUnlocked(reward, before))
}
