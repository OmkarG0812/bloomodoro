import { DRAWING_COUNT, treeDrawing } from './treeDrawing.js'

// For admin accounts: a sample of every tree drawing at every size, so all
// of them can be seen on the island. They aren't real focus sessions, so
// they never count towards minutes, streaks or garden rewards.

const SIZES = [15, 25, 50] // minutes: a small, a middle and a big tree

// treeDrawing() picks the drawing from a tree's seed, so look for the
// first seed that gives each drawing
function oneSeedPerDrawing() {
  const seeds = new Map() // drawing picture -> seed
  for (let seed = 1; seeds.size < DRAWING_COUNT; seed += 1) {
    const { src } = treeDrawing(seed, 25)
    if (!seeds.has(src)) seeds.set(src, seed)
  }
  return [...seeds.values()]
}

// Shaped like rows from the focus_sessions table, plus `sample: true`
export const SAMPLE_TREES = oneSeedPerDrawing().flatMap((seed, index) =>
  SIZES.map((minutes) => ({
    id: `sample-${index + 1}-${minutes}`,
    sample: true,
    number: index + 1,
    tree_seed: seed,
    planned_minutes: minutes,
    focused_seconds: minutes * 60,
    subject: null,
    started_at: null,
  })),
)
