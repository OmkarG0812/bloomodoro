// Spread the garden structures evenly between the trees, so the meadow
// doesn't end with a row of buildings. Both lists keep their own order.
//   trees: [T, T, T, T], structures: [A, B]  →  [T, A, T, T, B, T]
export function mixIntoMeadow(trees, structures) {
  const total = trees.length + structures.length
  const spots = new Set(
    structures.map((_, k) => Math.round(((k + 0.5) * total) / structures.length - 0.5)),
  )

  const result = []
  let tree = 0
  let structure = 0
  for (let i = 0; i < total; i += 1) {
    if (spots.has(i) && structure < structures.length) {
      result.push({ type: 'structure', item: structures[structure] })
      structure += 1
    } else {
      result.push({ type: 'tree', item: trees[tree] })
      tree += 1
    }
  }
  return result
}
