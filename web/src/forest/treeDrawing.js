import { between, pick, seededRandom } from '../lib/random.js'
import tree1 from '../assets/trees/tree-1.webp'
import tree2 from '../assets/trees/tree-2.webp'
import tree3 from '../assets/trees/tree-3.webp'
import tree4 from '../assets/trees/tree-4.webp'
import tree5 from '../assets/trees/tree-5.webp'
import tree6 from '../assets/trees/tree-6.webp'
import tree7 from '../assets/trees/tree-7.webp'
import tree8 from '../assets/trees/tree-8.webp'

// The 8 cherry tree drawings. All share one canvas size (500 × 381) with the
// mound at the bottom centre, so any of them can stand in the same spot.
const DRAWINGS = [tree1, tree2, tree3, tree4, tree5, tree6, tree7, tree8]
export const DRAWING_COUNT = DRAWINGS.length

// Longer sessions grow bigger trees
function sizeFor(minutes) {
  if (minutes >= 50) return 1
  if (minutes >= 25) return 0.9
  return 0.8
}

// How one tree looks. The seed was saved with its session, so the same
// session always gets the same drawing, direction, size and sway.
export function treeDrawing(seed, minutes) {
  const random = seededRandom(seed)
  return {
    src: pick(random, DRAWINGS),
    flipped: random() < 0.5,
    scale: sizeFor(minutes) * between(random, 0.94, 1.04),
    swayTime: between(random, 5, 8), // seconds for one sway, so trees don't move in step
    swayDelay: between(random, 0, 8),
  }
}
