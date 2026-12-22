import { pictureOf } from './pictures.js'
import { motionFor } from './rewardMotion.js'
import styles from './GardenIsland.module.css'

// A tree or garden reward with its own little movements. The outer span
// (data-wiggle) is what bounces when it's tapped or dropped.
function ItemPicture({ item }) {
  return item.kind === 'tree' ? <TreePicture item={item} /> : <RewardPicture item={item} />
}

// Trees sway gently all the time, and bend when a gust of wind rolls across
// the island (see .sway and .bends in the CSS)
function TreePicture({ item }) {
  const picture = pictureOf(item)
  return (
    <span
      className={`${styles.picture} ${styles.sway} ${styles.bends}`}
      data-wiggle
      style={{ '--sway-time': `${picture.swayTime}s`, '--sway-delay': `${-picture.swayDelay}s` }}
    >
      <img
        src={picture.src}
        width={picture.width}
        height={picture.height}
        alt=""
        draggable="false"
        style={{ transform: `scaleX(${picture.flipped ? -1 : 1})` }}
      />
    </span>
  )
}

function RewardPicture({ item }) {
  const motion = motionFor(item.reward.id)
  const { src, width, height } = pictureOf(item)
  const className = [
    styles.picture,
    motion.bends && styles.bends,
    motion.breathes && styles.breathes,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={className} data-wiggle>
      <img src={motion.base ?? src} width={width} height={height} alt="" draggable="false" />

      {motion.parts?.map((part) => (
        <span
          key={part.src}
          className={`${styles.part} ${styles[part.motion]}`}
          data-part
          style={{ transformOrigin: `${part.pivot[0]}% ${part.pivot[1]}%` }}
        >
          <img src={part.src} width={width} height={height} alt="" draggable="false" />
          {part.light && <Light spot={part.light} />}
        </span>
      ))}

      {motion.lights?.map((spot) => <Light key={spot.join()} spot={spot} />)}
      {motion.water?.map((spot, index) => <Water key={spot.join()} spot={spot} index={index} />)}
      {motion.fireflies && <Fireflies />}
    </span>
  )
}

// A warm glow that flickers like a candle
function Light({ spot: [x, y, size] }) {
  return (
    <span
      className={styles.light}
      aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, animationDelay: `${-x / 20}s` }}
    />
  )
}

// Two rings spreading out on the water, and a glint that twinkles
function Water({ spot: [x, y, width], index }) {
  const place = { left: `${x}%`, top: `${y}%`, width: `${width}%` }
  const delay = index * 1.3
  return (
    <>
      <span className={styles.ripple} aria-hidden="true" style={{ ...place, animationDelay: `${delay}s` }} />
      <span
        className={styles.ripple}
        aria-hidden="true"
        style={{ ...place, animationDelay: `${delay + 1.6}s` }}
      />
      <span
        className={styles.glint}
        aria-hidden="true"
        style={{ left: `${x + width / 3}%`, top: `${y - 4}%`, animationDelay: `${delay + 0.8}s` }}
      />
    </>
  )
}

// Three tiny lights drifting around, each on its own path (see .firefly)
function Fireflies() {
  return (
    <span className={styles.fireflies} aria-hidden="true">
      <span className={styles.firefly} />
      <span className={styles.firefly} />
      <span className={styles.firefly} />
    </span>
  )
}

export default ItemPicture
