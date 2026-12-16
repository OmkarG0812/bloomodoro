// The rules of the three memory games, kept apart from the screens so they
// can be tested. `random` is a function like Math.random (tests pass a
// seeded one, so the "random" results are always the same).

// ---------- Petal Pairs ----------

// Every picture twice, shuffled. Each card gets a `key` so React can tell
// the two copies apart.
export function makePairsDeck(pictureIds, random = Math.random) {
  const cards = pictureIds.flatMap((id) => [
    { key: `${id}-a`, id },
    { key: `${id}-b`, id },
  ])
  return shuffle(cards, random)
}

// Fisher–Yates shuffle: every order is equally likely
export function shuffle(items, random = Math.random) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// ---------- Sakuroo Says ----------

export const BLOSSOM_COUNT = 4

// The order grows by one random blossom every round
export function extendSequence(sequence, random = Math.random) {
  return [...sequence, Math.floor(random() * BLOSSOM_COUNT)]
}

// After each tap: 'wrong', 'more' (correct so far) or 'complete' (whole order right)
export function checkTaps(sequence, taps) {
  const last = taps.length - 1
  if (taps[last] !== sequence[last]) return 'wrong'
  return taps.length === sequence.length ? 'complete' : 'more'
}

// ---------- Number Bloom ----------

export const START_DIGITS = 3
export const LIVES = 2

// A number with `length` digits that never starts with 0
export function makeNumber(length, random = Math.random) {
  let digits = String(1 + Math.floor(random() * 9))
  while (digits.length < length) digits += Math.floor(random() * 10)
  return digits
}

// How long the number stays on screen: a little longer for longer numbers
export function showTimeMs(length) {
  return 1000 + length * 450
}

// Spaces and dashes typed by the student don't count
export function sameNumber(answer, number) {
  return answer.replace(/[\s-]/g, '') === number
}
