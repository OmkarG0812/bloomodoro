import { artHeight, GARDEN_ART } from './gardenArt.js'
import { treeDrawing } from './treeDrawing.js'

const TREE_WIDTH = 165
const REWARD_WIDTH = 140

// The whole picture of a tree or reward and how big it's drawn. Its shadow
// uses this too.
export function pictureOf(item) {
  if (item.kind === 'tree') {
    const drawing = treeDrawing(item.tree.tree_seed, item.tree.planned_minutes)
    const width = Math.round(TREE_WIDTH * drawing.scale)
    return { ...drawing, width, height: Math.round(width * 0.762) }
  }
  return {
    src: GARDEN_ART[item.reward.id],
    flipped: false,
    width: REWARD_WIDTH,
    height: Math.round(artHeight(REWARD_WIDTH)),
  }
}
