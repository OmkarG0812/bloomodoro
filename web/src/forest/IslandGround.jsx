import { memo } from 'react'
import { cellKey, islandBounds, TILE_H, TILE_W, toScreen } from './island.js'
import grassTexture from '../assets/island/grass.webp'
import styles from './GardenIsland.module.css'

// How the ground is drawn (all in SVG):
//
// 1. Every plot becomes a soft round blob.
// 2. A "gooey" filter blurs the blobs together and then sharpens the edge
//    again, so neighbours melt into one smooth island with a rounded coast.
//    A little noise makes that coast uneven, like watercolour.
// 3. That shape is used as a stencil ("mask"): grass shows through it.
// 4. The same shape stretched downwards is the island's thickness (the rim),
//    painted in earth and stone colours, with a soft shadow underneath.

const RIM = 34 // how thick the island looks, in pixels
const PAD = 120 // room around the island inside the picture

// The blob for each plot: an oval as wide as a plot and a bit more,
// so neighbouring blobs overlap
const BLOB_RX = TILE_W * 0.6
const BLOB_RY = TILE_H * 0.6

function Blobs({ cells, freshKeys, offsetLeft, offsetTop }) {
  return cells.map(({ x, y }) => {
    const { left, top } = toScreen(x, y)
    const fresh = freshKeys.has(cellKey(x, y))
    return (
      <ellipse
        key={cellKey(x, y)}
        className={fresh ? styles.freshLand : undefined}
        // new land swells out from the middle outwards
        style={fresh ? { animationDelay: `${Math.hypot(x, y) * 0.08}s` } : undefined}
        cx={left - offsetLeft}
        cy={top - offsetTop}
        rx={BLOB_RX}
        ry={BLOB_RY}
        fill="white"
      />
    )
  })
}

// cells: the island's plots. freshKeys: plots that just appeared.
function IslandGround({ cells, freshKeys }) {
  const bounds = islandBounds(cells)
  const offsetLeft = bounds.minLeft - PAD
  const offsetTop = bounds.minTop - PAD
  const width = bounds.maxLeft - bounds.minLeft + PAD * 2
  const height = bounds.maxTop - bounds.minTop + PAD * 2 + RIM
  const blobs = <Blobs cells={cells} freshKeys={freshKeys} offsetLeft={offsetLeft} offsetTop={offsetTop} />
  const everywhere = { x: 0, y: 0, width, height }

  return (
    <svg
      className={styles.ground}
      style={{ left: offsetLeft, top: offsetTop }}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        {/* Blur + sharpen = blobs melting together (a "gooey" filter) */}
        <filter id="island-shape" {...everywhere} filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="16" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12" result="goo" />
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="goo" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* The same shape, stretched down by RIM: the island's thickness */}
        <filter id="island-slab" {...everywhere} filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="16" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12" result="goo" />
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="goo" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          <feMorphology operator="dilate" radius={`0 ${RIM / 2}`} />
          <feOffset dy={RIM / 2} />
        </filter>
        {/* A little bigger than the island, for a painted outline */}
        <filter id="island-edge" {...everywhere} filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="16" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12" result="goo" />
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="goo" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          <feMorphology operator="dilate" radius="3" />
        </filter>
        <filter id="island-shadow" {...everywhere} filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="12" />
        </filter>

        <mask id="island-top" maskUnits="userSpaceOnUse" {...everywhere}>
          <g filter="url(#island-shape)">{blobs}</g>
        </mask>
        <mask id="island-rim" maskUnits="userSpaceOnUse" {...everywhere}>
          <g filter="url(#island-slab)">{blobs}</g>
        </mask>
        <mask id="island-outline" maskUnits="userSpaceOnUse" {...everywhere}>
          <g filter="url(#island-edge)">{blobs}</g>
        </mask>

        {/* The painted grass, tilted to lie flat on the island */}
        <pattern
          id="grass"
          patternUnits="userSpaceOnUse"
          width="300"
          height="300"
          patternTransform="scale(1 0.5) rotate(45)"
        >
          <image href={grassTexture} width="300" height="300" />
        </pattern>
        <radialGradient id="sunlight" cx="45%" cy="40%" r="55%">
          <stop offset="0" stopColor="#fffbe8" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fffbe8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft shadow on the "sea" below */}
      <g filter="url(#island-shadow)" transform="translate(0 16)">
        <rect {...everywhere} fill="rgb(91 70 56 / 0.18)" mask="url(#island-rim)" />
      </g>

      {/* the rim, from the darkest bottom edge up to the soil under the grass */}
      <rect {...everywhere} fill="#9a8466" mask="url(#island-rim)" />
      <g transform={`translate(0 ${RIM - 9})`}>
        <rect {...everywhere} fill="#b9a68a" mask="url(#island-top)" />
      </g>
      <g transform={`translate(0 ${RIM - 19})`}>
        <rect {...everywhere} fill="#d3c3a8" mask="url(#island-top)" />
      </g>
      <g transform="translate(0 7)">
        <rect {...everywhere} fill="#8c6f4e" mask="url(#island-top)" />
      </g>

      {/* the grass on top, with a painted darker outline and soft sunlight */}
      <rect {...everywhere} fill="#8d9a46" mask="url(#island-outline)" />
      <rect {...everywhere} fill="url(#grass)" mask="url(#island-top)" />
      <rect {...everywhere} fill="url(#sunlight)" mask="url(#island-top)" />
    </svg>
  )
}

// memo: the ground only re-draws when the island's shape changes
export default memo(IslandGround)
