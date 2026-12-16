// A simple filled five-petal flower, drawn in the current text colour.
// Used on game cards and the Sakuroo Says blossoms.
const PETAL_ANGLES = [0, 72, 144, 216, 288]

function FlowerMark({ size = 32 }) {
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} aria-hidden="true">
      {PETAL_ANGLES.map((angle) => (
        <ellipse
          key={angle}
          cx="0"
          cy="-5.6"
          rx="3.7"
          ry="5.6"
          transform={`rotate(${angle})`}
          fill="currentColor"
        />
      ))}
      <circle r="2.3" fill="rgb(122 46 89 / 0.35)" />
    </svg>
  )
}

export default FlowerMark
