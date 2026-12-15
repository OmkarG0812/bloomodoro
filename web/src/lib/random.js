// A tiny "seeded" random number generator (mulberry32).
// Math.random() gives different numbers every time; this gives the SAME
// sequence for the same seed. That's how a tree looks identical every time
// the forest is drawn: its saved seed always produces the same shapes.
export function seededRandom(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 // a number from 0 up to (not including) 1
  }
}

export function between(random, min, max) {
  return min + random() * (max - min)
}

export function pick(random, items) {
  return items[Math.floor(random() * items.length)]
}
