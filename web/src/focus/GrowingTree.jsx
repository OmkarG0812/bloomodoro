import styles from './GrowingTree.module.css'
import seed from '../assets/growth/stage-1.webp'
import sprout from '../assets/growth/stage-2.webp'
import sapling from '../assets/growth/stage-3.webp'
import buds from '../assets/growth/stage-4.webp'
import bloom from '../assets/growth/stage-5.webp'

const STAGES = [
  { src: seed, name: 'a seed' },
  { src: sprout, name: 'a sprout' },
  { src: sapling, name: 'a sapling' },
  { src: buds, name: 'a young tree with buds' },
  { src: bloom, name: 'a tree in full bloom' },
]

// Which stage to show: each one lasts a fifth of the session
function stageFor(progress) {
  return Math.min(STAGES.length - 1, Math.max(0, Math.floor(progress * STAGES.length)))
}

// The little tree that grows during a focus session.
// All five pictures sit on top of each other and only the current one is
// visible, so the browser has them all loaded and can fade between them.
function GrowingTree({ progress = 0, size = 220 }) {
  const current = stageFor(progress)

  return (
    <div
      className={styles.growing}
      style={{ width: size }}
      role="img"
      aria-label={`Your tree is ${STAGES[current].name}`}
    >
      {STAGES.map((stage, index) => (
        <img
          key={stage.src}
          src={stage.src}
          width={size}
          height={Math.round(size * 0.952)}
          alt=""
          draggable="false"
          className={`${styles.stage} ${index === current ? styles.current : ''}`}
        />
      ))}
    </div>
  )
}

export default GrowingTree
