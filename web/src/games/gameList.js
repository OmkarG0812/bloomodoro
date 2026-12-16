// The memory games. `unit` is what the score counts; Petal Pairs is scored
// in moves, so a lower score is better there.
export const GAMES = [
  {
    id: 'pairs',
    name: 'Petal Pairs',
    path: '/games/pairs',
    about: 'Turn over two cards at a time and find all 8 pairs in as few moves as you can.',
    unit: 'moves',
    lowerIsBetter: true,
  },
  {
    id: 'says',
    name: 'Sakuroo Says',
    path: '/games/says',
    about: 'Watch the blossoms light up and sing, then play the same order back. It grows every round.',
    unit: 'rounds',
    lowerIsBetter: false,
  },
  {
    id: 'numbers',
    name: 'Number Bloom',
    path: '/games/numbers',
    about: 'Remember a number for a moment, then type it back. Each right answer adds a digit.',
    unit: 'digits',
    lowerIsBetter: false,
  },
]

export function gameById(id) {
  return GAMES.find((game) => game.id === id)
}

export function isBetter(game, score, best) {
  return game.lowerIsBetter ? score < best : score > best
}

// e.g. "18 moves", "1 round"
export function scoreText(game, score) {
  const unit = score === 1 ? game.unit.replace(/s$/, '') : game.unit
  return `${score} ${unit}`
}
