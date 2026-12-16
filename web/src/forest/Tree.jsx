import styles from './Tree.module.css'
import { treeDrawing } from './treeDrawing.js'

// One cherry tree from the Study Forest.
// The seed was saved with the session, so the same session always picks the
// same drawing, the same direction and the same tiny size change.
function Tree({ seed, minutes = 25, size = 120, label }) {
  const { src: drawing, flipped, scale } = treeDrawing(seed, minutes)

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
