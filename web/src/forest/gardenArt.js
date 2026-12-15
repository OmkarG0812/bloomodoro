// Pictures for the garden rewards, by reward id (see rewards.js).
// All share one canvas size (446 × 384) with the ground at the bottom centre.
import bench from '../assets/garden/bench.webp'
import bridge from '../assets/garden/bridge.webp'
import lantern from '../assets/garden/lantern.webp'
import pagoda from '../assets/garden/pagoda.webp'
import pond from '../assets/garden/pond.webp'
import statue from '../assets/garden/statue.webp'
import teahouse from '../assets/garden/teahouse.webp'
import torii from '../assets/garden/torii.webp'

export const GARDEN_ART = { bench, bridge, lantern, pagoda, pond, statue, teahouse, torii }

// Height for a given width, keeping the 446 × 384 shape
export function artHeight(width) {
  return Math.round(width * 0.861)
}
