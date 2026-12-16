import styles from './PetalBurst.module.css'

// Six petals fly out from one spot and fade away. It only draws once:
// render it with a new `key` to play it again.
const ANGLES = [0, 60, 120, 180, 240, 300]

function PetalBurst() {
  return (
    <span className={styles.burst} aria-hidden="true">
      {ANGLES.map((angle) => (
        <span key={angle} className={styles.petal} style={{ '--angle': `${angle}deg` }} />
      ))}
    </span>
  )
}

export default PetalBurst
