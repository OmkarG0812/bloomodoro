import { useEffect, useMemo, useRef } from 'react'
import { between, pick, seededRandom } from '../lib/random.js'
import { toScreen } from './island.js'
import styles from './GardenIsland.module.css'

// Wing colours: [fill, outline]
const COLOURS = [
  ['#f8b4cb', '#d27f9c'],
  ['#fff4f7', '#dea2b4'],
  ['#dcc8f2', '#a689c9'],
  ['#ffe7a3', '#d3ab55'],
]
const SPEED = 38 // pixels a second
const STOPS = 6 // places each butterfly flies past on its loop

// A point on a smooth curve through p1 and p2 (a Catmull-Rom spline), using
// the points either side to decide how it bends. t goes from 0 to 1.
function curve(p0, p1, p2, p3, t) {
  const along = (a, b, c, d) =>
    0.5 *
    (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
  return { x: along(p0.x, p1.x, p2.x, p3.x), y: along(p0.y, p1.y, p2.y, p3.y) }
}

// One butterfly's flight: a smooth loop above a few random plots, as
// keyframes for the Web Animations API, spaced so it flies at a steady speed
function flight(cells, random) {
  const stops = Array.from({ length: STOPS }, () => {
    const cell = pick(random, cells)
    const { left, top } = toScreen(cell.x, cell.y)
    return { x: left + between(random, -40, 40), y: top - between(random, 50, 130) }
  })
  const points = []
  stops.forEach((_, i) => {
    const around = [-1, 0, 1, 2].map((step) => stops[(i + step + STOPS) % STOPS])
    for (let s = 0; s < 12; s++) points.push(curve(...around, s / 12))
  })
  points.push(points[0])

  let travelled = 0
  const distances = points.map((point, i) => {
    if (i > 0) travelled += Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y)
    return travelled
  })
  return {
    keyframes: points.map((point, i) => ({
      transform: `translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px)`,
      offset: distances[i] / travelled,
    })),
    duration: (travelled / SPEED) * 1000,
    startAt: random(),
    colour: pick(random, COLOURS),
  }
}

// A few butterflies drifting over the island. More come as it grows.
function Butterflies({ cells }) {
  const count = Math.min(5, 2 + Math.floor(cells.length / 30))
  const flights = useMemo(
    () => Array.from({ length: count }, (_, i) => flight(cells, seededRandom(cells.length * 31 + i))),
    [cells, count],
  )
  return flights.map((one, i) => <Butterfly key={i} {...one} />)
}

function Butterfly({ keyframes, duration, startAt, colour: [fill, line] }) {
  const ref = useRef(null)

  useEffect(() => {
    const animation = ref.current.animate(keyframes, { duration, iterations: Infinity })
    animation.currentTime = startAt * duration // so they don't all set off together
    return () => animation.cancel()
  }, [keyframes, duration, startAt])

  const wing = 'M0 0C-3-8-11-10-11-4c0 4 6 5 11 4ZM0 0c-4 2-9 4-7 8 2 2 6-3 7-8Z'
  return (
    <span ref={ref} className={styles.butterfly} aria-hidden="true">
      <svg className={styles.butterflyBody} viewBox="-12 -11 24 22" width="20" height="18">
        <path className={styles.wing} d={wing} fill={fill} stroke={line} strokeWidth="0.8" />
        <g transform="scale(-1 1)">
          <path className={styles.wing} d={wing} fill={fill} stroke={line} strokeWidth="0.8" />
        </g>
        <path d="M0-5V6" stroke="#6b4f42" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export default Butterflies
