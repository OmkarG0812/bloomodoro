import { longestStreak } from '../lib/stats.js'

// Garden rewards: pieces that appear in the Study Forest once the student
// reaches a milestone. Each one checks one number (its "measure"):
//   trees  → trees planted (all time)
//   hours  → hours focused (all time)
//   streak → longest run of study days in a row
//   tasks  → tasks finished (all time)
//   recall → flashcard reviews, where one blurt counts as BLURT_WORTH
//   games  → memory games played
// They're listed roughly from easiest to hardest, so the first locked one
// is a good "next goal".
export const REWARDS = [
  { id: 'lantern', name: 'Stone lantern', measure: 'trees', target: 1 },
  { id: 'flowerbed', name: 'Flower bed', measure: 'tasks', target: 1 },
  { id: 'bench', name: 'Garden bench', measure: 'trees', target: 5 },
  { id: 'swing', name: 'Wooden swing', measure: 'games', target: 3 },
  { id: 'bridge', name: 'Red bridge', measure: 'streak', target: 3 },
  { id: 'windchime', name: 'Wind chime', measure: 'tasks', target: 10 },
  { id: 'owl', name: 'Wise owl', measure: 'recall', target: 25 },
  { id: 'pond', name: 'Koi pond', measure: 'hours', target: 5 },
  { id: 'torii', name: 'Torii gate', measure: 'trees', target: 15 },
  { id: 'bunnies', name: 'Bunny friends', measure: 'tasks', target: 30 },
  { id: 'teahouse', name: 'Tea house', measure: 'streak', target: 7 },
  { id: 'treehouse', name: 'Treehouse', measure: 'games', target: 25 },
  { id: 'basin', name: 'Water basin', measure: 'recall', target: 150 },
  { id: 'pagoda', name: 'Pagoda', measure: 'hours', target: 25 },
  { id: 'well', name: 'Wishing well', measure: 'tasks', target: 60 },
  { id: 'statue', name: 'Sakuroo statue', measure: 'trees', target: 50 },
]

// A blurt takes a few minutes of hard thinking, so it's worth more than one card
export const BLURT_WORTH = 5

// sessions: every focus session with started_at, focused_seconds, completed, planted
// counts: { tasks, reviews, blurts, games } from fetchActivityCounts()
export function gardenStats(sessions, counts = {}) {
  const seconds = sessions.reduce((sum, session) => sum + session.focused_seconds, 0)
  return {
    trees: sessions.filter((session) => session.planted).length,
    hours: seconds / 3600,
    streak: longestStreak(sessions),
    tasks: counts.tasks ?? 0,
    recall: (counts.reviews ?? 0) + (counts.blurts ?? 0) * BLURT_WORTH,
    games: counts.games ?? 0,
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
  switch (measure) {
    case 'trees':
      return target === 1 ? 'Plant your first tree' : `Plant ${target} trees`
    case 'hours':
      return `Focus for ${target} hours in total`
    case 'streak':
      return `Study ${target} days in a row`
    case 'tasks':
      return target === 1 ? 'Finish your first task' : `Finish ${target} tasks`
    case 'recall':
      return `Review ${target} flashcards (a blurt counts as ${BLURT_WORTH})`
    default:
      return `Play ${target} memory games`
  }
}

const UNITS = { trees: 'trees', streak: 'days', tasks: 'tasks', recall: 'reviews', games: 'games' }

// e.g. "3 / 5 trees" or "2.5 / 25 h"
export function rewardCount(reward, stats) {
  const have = stats[reward.measure]
  if (reward.measure === 'hours') {
    const rounded = Math.floor(Math.min(have, reward.target) * 10) / 10
    return `${rounded} / ${reward.target} h`
  }
  return `${Math.min(have, reward.target)} / ${reward.target} ${UNITS[reward.measure]}`
}

// The first locked reward, to show "next up" on the Home page
export function nextReward(stats) {
  return REWARDS.find((reward) => !isUnlocked(reward, stats)) ?? null
}

// Rewards unlocked between two moments: locked in `before`, open in `after`
export function newlyUnlocked(before, after) {
  return REWARDS.filter((reward) => isUnlocked(reward, after) && !isUnlocked(reward, before))
}

// Rewards that `sessionId` unlocked: compare the garden with and without it
export function rewardsUnlockedBy(sessionId, sessions, counts) {
  const before = gardenStats(
    sessions.filter((session) => session.id !== sessionId),
    counts,
  )
  return newlyUnlocked(before, gardenStats(sessions, counts))
}

// Rewards unlocked by the last `amount` of one measure, e.g. the task that
// was just ticked: rewardsUnlockedByChange(stats, 'tasks', 1)
export function rewardsUnlockedByChange(stats, measure, amount) {
  const before = { ...stats, [measure]: stats[measure] - amount }
  return newlyUnlocked(before, stats)
}
