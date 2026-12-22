import { cellNoise, TILE_H, TILE_W } from './island.js'
import boulder from '../assets/island/boulder.webp'
import bush from '../assets/island/bush.webp'
import fern from '../assets/island/fern.webp'
import petals from '../assets/island/petals.webp'
import pinkFlowers from '../assets/island/pink-flowers.webp'
import pinkShrub from '../assets/island/pink-shrub.webp'
import steppingStone2 from '../assets/island/stepping-stone-2.webp'
import steppingStone from '../assets/island/stepping-stone.webp'
import stones from '../assets/island/stones.webp'
import tallGrass from '../assets/island/tall-grass.webp'
import tuft from '../assets/island/tuft.webp'
import whiteFlowers from '../assets/island/white-flowers.webp'

// The little things growing on empty plots, like in the reference picture.
// width: how wide it's drawn. flat: lies on the ground, so it's always
// drawn underneath trees. sways: a plant, so it bends in the wind.
// weight: how common it is.
const DECORATIONS = [
  { name: 'tuft', src: tuft, width: 34, weight: 16, sways: true },
  { name: 'tall-grass', src: tallGrass, width: 38, weight: 8, sways: true },
  { name: 'white-flowers', src: whiteFlowers, width: 40, weight: 12, sways: true },
  { name: 'pink-flowers', src: pinkFlowers, width: 40, weight: 9, sways: true },
  { name: 'fern', src: fern, width: 46, weight: 7, sways: true },
  { name: 'boulder', src: boulder, width: 54, weight: 3 },
  { name: 'stones', src: stones, width: 44, weight: 4 },
  { name: 'stepping-stone', src: steppingStone, width: 50, weight: 4, flat: true },
  { name: 'stepping-stone-2', src: steppingStone2, width: 46, weight: 4, flat: true },
  { name: 'petals', src: petals, width: 30, weight: 10, flat: true },
  { name: 'bush', src: bush, width: 48, weight: 5, sways: true },
  { name: 'pink-shrub', src: pinkShrub, width: 48, weight: 5, sways: true },
]

const TOTAL_WEIGHT = DECORATIONS.reduce((sum, item) => sum + item.weight, 0)
const CHANCE = 0.62 // about 6 in 10 plots get something

// The decoration for one plot, or null for plain grass. Uses the plot's own
// fixed random numbers, so a plot always grows the same thing.
export function decorationFor(x, y) {
  if (cellNoise(x, y, 10) > CHANCE) return null
  let pick = cellNoise(x, y, 11) * TOTAL_WEIGHT
  const decoration = DECORATIONS.find((item) => (pick -= item.weight) < 0) ?? DECORATIONS[0]
  return {
    ...decoration,
    // somewhere inside the plot, not always dead centre
    shiftLeft: (cellNoise(x, y, 12) - 0.5) * TILE_W * 0.42,
    shiftTop: (cellNoise(x, y, 13) - 0.5) * TILE_H * 0.42,
    flip: cellNoise(x, y, 14) < 0.5,
    scale: 1.05 + cellNoise(x, y, 15) * 0.4,
  }
}
