import { useId } from 'react'
import styles from './Blossom.module.css'

// One sakura petal pointing up, the same shape as logo/logo.svg
const PETAL = 'M100 96 C68 80, 66 30, 86 20 L100 32 L114 20 C134 30, 132 80, 100 96 Z'
const PETAL_COUNT = 5
const BASE_Y = 96 // where a petal starts, next to the centre
const TIP_Y = 16 // just past the petal tips

// progress: 0 = no petals filled, 1 = full bloom.
// Petals fill one after another, clockwise from the top,
// and each one fills gradually from its base to its tip.
function Blossom({ progress = 0, size = 200, label }) {
  // useId gives each blossom on the page its own clip-path names,
  // so two blossoms never borrow each other's fill.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: PETAL_COUNT }, (_, i) => {
        // How full this petal is, from 0 to 1
        const petalFill = Math.min(Math.max(progress * PETAL_COUNT - i, 0), 1)
        const fillTop = BASE_Y - petalFill * (BASE_Y - TIP_Y)
        const clipId = `${id}-petal-${i}`

        return (
          <g key={i} transform={`rotate(${i * 72} 100 100)`}>
            <clipPath id={clipId}>
              <rect x="0" y={fillTop} width="200" height={200 - fillTop} />
            </clipPath>
            <path d={PETAL} className={styles.empty} />
            <path d={PETAL} className={styles.filled} clipPath={`url(#${clipId})`} />
            <path d={PETAL} className={styles.outline} />
          </g>
        )
      })}
      <circle cx="100" cy="100" r="16" className={styles.centre} />
    </svg>
  )
}

export default Blossom
