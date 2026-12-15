import { between, pick, seededRandom } from '../lib/random.js'
import styles from './Tree.module.css'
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

// Longer sessions grow bigger trees
function sizeFor(minutes) {
  if (minutes >= 50) return 1
  if (minutes >= 25) return 0.9
  return 0.8
}

// One cherry tree from the Study Forest.
// The seed was saved with the session, so the same session always picks the
// same drawing, the same direction and the same tiny size change.
function Tree({ seed, minutes = 25, size = 120, label }) {
  const random = seededRandom(seed)
  const drawing = pick(random, DRAWINGS)
  const flipped = random() < 0.5
  const scale = sizeFor(minutes) * between(random, 0.94, 1.04)

  return (
    <img
      className={styles.tree}
      src={drawing}
      width={size}
      height={Math.round(size * 0.762)}
      alt={label ?? ''}
      draggable="false"
      style={{ transform: `scale(${flipped ? -scale : scale}, ${scale})` }}
    />
  )
}

export default Tree
