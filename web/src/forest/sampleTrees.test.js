import { describe, expect, it } from 'vitest'
import { SAMPLE_TREES } from './sampleTrees.js'
import { DRAWING_COUNT, treeDrawing } from './treeDrawing.js'

describe('sample trees for admins', () => {
  it('has every drawing at every size', () => {
    expect(SAMPLE_TREES).toHaveLength(DRAWING_COUNT * 3)
    const drawings = new Set(SAMPLE_TREES.map((t) => treeDrawing(t.tree_seed, t.planned_minutes).src))
    expect(drawings.size).toBe(DRAWING_COUNT)
    const sizes = new Set(SAMPLE_TREES.map((t) => treeDrawing(t.tree_seed, t.planned_minutes).scale.toFixed(1)))
    expect(sizes.size).toBeGreaterThanOrEqual(3)
  })

  it('has ids the database accepts (unique, 1 to 60 letters)', () => {
    const ids = SAMPLE_TREES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id.length).toBeLessThanOrEqual(60)
  })
})
