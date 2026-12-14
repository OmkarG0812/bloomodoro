import { useState } from 'react'
import styles from './FallingPetals.module.css'

// A small notched sakura petal
const PETAL = 'M10 23 C3 17, 2 7, 6 2 L10 5 L14 2 C18 7, 17 17, 10 23 Z'

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

// Each petal gets its own size, speed, starting point and sway,
// so the fall never looks like a repeating pattern.
function makePetals(count) {
  return Array.from({ length: count }, () => {
    const fall = randomBetween(9, 16) // seconds from top to bottom
    return {
      left: `${randomBetween(0, 100)}%`,
      '--size': `${randomBetween(12, 21)}px`,
      '--fall': `${fall}s`,
      // A negative delay starts the petal part-way down,
      // so the page never opens with an empty sky.
      '--delay': `${-randomBetween(0, fall)}s`,
      '--drift': `${randomBetween(4, 14)}cqw`,
      '--sway': `${randomBetween(12, 30)}px`,
      '--spin': `${randomBetween(4, 8)}s`,
      '--opacity': randomBetween(0.55, 0.9).toFixed(2),
    }
  })
}

// Fills its parent (which needs position: relative) with drifting petals.
// Purely decorative: screen readers skip it and clicks pass straight through.
function FallingPetals({ count = 12 }) {
  // Random values are made once, when the component first appears
  const [petals] = useState(() => makePetals(count))

  return (
    <div className={styles.layer} aria-hidden="true">
      {petals.map((style, i) => (
        <span key={i} className={styles.petal} style={style}>
          <svg viewBox="0 0 20 24">
            <path d={PETAL} />
          </svg>
        </span>
      ))}
    </div>
  )
}

export default FallingPetals
