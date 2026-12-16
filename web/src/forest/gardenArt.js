// Pictures for the garden rewards, by reward id (see rewards.js).
// All share one canvas size (446 × 384) with the ground at the bottom centre.
import basin from '../assets/garden/basin.webp'
import bench from '../assets/garden/bench.webp'
import bridge from '../assets/garden/bridge.webp'
import bunnies from '../assets/garden/bunnies.webp'
import flowerbed from '../assets/garden/flowerbed.webp'
import lantern from '../assets/garden/lantern.webp'
import owl from '../assets/garden/owl.webp'
import pagoda from '../assets/garden/pagoda.webp'
import pond from '../assets/garden/pond.webp'
import statue from '../assets/garden/statue.webp'
import swing from '../assets/garden/swing.webp'
import teahouse from '../assets/garden/teahouse.webp'
import torii from '../assets/garden/torii.webp'
import treehouse from '../assets/garden/treehouse.webp'
import well from '../assets/garden/well.webp'
import windchime from '../assets/garden/windchime.webp'

export const GARDEN_ART = {
  basin,
  bench,
  bridge,
  bunnies,
  flowerbed,
  lantern,
  owl,
  pagoda,
  pond,
  statue,
  swing,
  teahouse,
  torii,
  treehouse,
  well,
  windchime,
}

// Height for a given width, keeping the 446 × 384 shape
export function artHeight(width) {
  return Math.round(width * 0.861)
}
