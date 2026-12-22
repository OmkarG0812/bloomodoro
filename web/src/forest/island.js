// The maths behind the garden island.
//
// The garden is a grid of square plots, seen from an angle ("isometric"),
// so every plot looks like a diamond twice as wide as it is tall. Plot
// (0, 0) is the middle of the island. Moving +1 in x goes down-right on
// screen, +1 in y goes down-left.

export const TILE_W = 120
export const TILE_H = 60

// Where a plot's centre is drawn, in pixels from the island's middle
export function toScreen(x, y) {
  return { left: ((x - y) * TILE_W) / 2, top: ((x + y) * TILE_H) / 2 }
}

// The opposite: which plot is under a point (for clicks and hovering)
export function toGrid(left, top) {
  const a = left / (TILE_W / 2)
  const b = top / (TILE_H / 2)
  // `+ 0` turns JavaScript's -0 into a plain 0
  return { x: Math.round((a + b) / 2) + 0, y: Math.round((b - a) / 2) + 0 }
}

export function cellKey(x, y) {
  return `${x},${y}`
}

// A fixed "random" number from 0 to 1 for each plot. The same plot always
// gets the same number, so the island looks the same on every visit.
export function cellNoise(x, y, salt = 0) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263) ^ Math.imul(salt + 7, 2246822519)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

// ---------- The island's shape ----------

export const START_RADIUS = 2.5
export const GROW_STEP = 1
export const MIN_FREE = 5 // always leave at least this many spots to choose from

// A plot is land when it's close enough to the middle. Each plot gets a
// little wobble, so the coast is uneven like a real island, not a circle.
export function isLand(x, y, radius) {
  const wobble = (cellNoise(x, y, 1) - 0.5) * 0.9
  return x * x + y * y <= (radius + wobble) ** 2
}

export function islandCells(radius) {
  const reach = Math.ceil(radius + 1)
  const cells = []
  for (let y = -reach; y <= reach; y += 1) {
    for (let x = -reach; x <= reach; x += 1) {
      if (isLand(x, y, radius)) cells.push({ x, y })
    }
  }
  return cells
}

// How big the island must be: every planted thing has to stand on land,
// and at least MIN_FREE spots must still be free. It never shrinks: nothing
// is ever removed, and a thing moved to the coast keeps the coast there.
export function radiusFor(takenKeys) {
  let radius = START_RADIUS
  for (;;) {
    const cells = islandCells(radius)
    const land = new Set(cells.map((cell) => cellKey(cell.x, cell.y)))
    const free = cells.filter((cell) => !takenKeys.has(cellKey(cell.x, cell.y)))
    const allOnLand = [...takenKeys].every((key) => land.has(key))
    if (free.length >= MIN_FREE && allOnLand) return radius
    radius += GROW_STEP
  }
}

// A good free spot when the student asks us to choose: near the middle,
// with a little randomness so trees don't line up in rings.
export function autoSpot(cells, takenKeys) {
  let best = null
  let bestScore = Infinity
  for (const cell of cells) {
    if (takenKeys.has(cellKey(cell.x, cell.y))) continue
    const score = Math.hypot(cell.x, cell.y) + cellNoise(cell.x, cell.y, 2) * 1.2
    if (score < bestScore) {
      best = cell
      bestScore = score
    }
  }
  return best
}

// Arrow keys move one step on screen: up, down, left or right.
// On this grid that means moving diagonally.
export const ARROW_STEPS = {
  ArrowUp: { x: -1, y: -1 },
  ArrowDown: { x: 1, y: 1 },
  ArrowLeft: { x: -1, y: 1 },
  ArrowRight: { x: 1, y: -1 },
}

// Things further back are drawn first, so nearer things cover them
export function depth(x, y) {
  return (x + y) * 10 + x
}

// The island's size on screen, for fitting it into the window
export function islandBounds(cells) {
  let minLeft = Infinity
  let maxLeft = -Infinity
  let minTop = Infinity
  let maxTop = -Infinity
  for (const { x, y } of cells) {
    const { left, top } = toScreen(x, y)
    minLeft = Math.min(minLeft, left - TILE_W / 2)
    maxLeft = Math.max(maxLeft, left + TILE_W / 2)
    minTop = Math.min(minTop, top - TILE_H / 2)
    maxTop = Math.max(maxTop, top + TILE_H / 2)
  }
  return { minLeft, maxLeft, minTop, maxTop }
}
