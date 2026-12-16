import { fetchActivityCounts, fetchAllSessions } from '../lib/db.js'
import { gardenStats, rewardsUnlockedByChange } from './rewards.js'

// Everything the garden rewards need, in one go
export async function loadGarden() {
  const [sessions, counts] = await Promise.all([fetchAllSessions(), fetchActivityCounts()])
  return { sessions, counts, stats: gardenStats(sessions, counts) }
}

// After the student does something (finishes a game, saves a blurt...),
// which rewards did it just unlock? Never throws: rewards are a bonus, so a
// failed check shouldn't spoil the thing they just did.
export async function checkNewRewards(measure, amount) {
  try {
    const { stats } = await loadGarden()
    return rewardsUnlockedByChange(stats, measure, amount)
  } catch {
    return []
  }
}
