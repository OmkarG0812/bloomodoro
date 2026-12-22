import owlBase from '../assets/garden/parts/owl-base.webp'
import owlBody from '../assets/garden/parts/owl-body.webp'
import swingBase from '../assets/garden/parts/swing-base.webp'
import swingSeat from '../assets/garden/parts/swing-seat.webp'
import teahouseBase from '../assets/garden/parts/teahouse-base.webp'
import teahouseLantern from '../assets/garden/parts/teahouse-lantern.webp'
import windchimeBase from '../assets/garden/parts/windchime-base.webp'
import windchimeChime from '../assets/garden/parts/windchime-chime.webp'

// How each garden reward comes alive on the island. Every setting is
// optional; positions are percentages of the picture (x across, y down).
//
// base, parts  some pictures are cut in two by design/tools/cut_parts.py:
//              the still part (base) and a piece that moves on its own,
//              turning around its pivot with the animation called `motion`
//              in GardenIsland.module.css
// lights       warm glows that flicker: [x, y, size as % of the width]
// water        ripples spreading and glints twinkling: [x, y, width %]
// bends        leans over when a gust of wind passes, like the trees
// breathes     a slow squash and stretch, for the living things
// fireflies    a few tiny lights drifting round it
// poke         what it does when tapped: 'wiggle' (the default), 'hop', or
//              'ring' (its moving part swings hard)
// sound        what tapping it plays (see sound.js)
export const REWARD_MOTION = {
  lantern: { lights: [[49, 42, 46]], fireflies: true, sound: 'lantern' },
  flowerbed: { bends: true, sound: 'rustle' },
  bench: { sound: 'knock' },
  swing: {
    base: swingBase,
    parts: [{ src: swingSeat, pivot: [50, 25], motion: 'swingSeat' }],
    poke: 'ring',
    sound: 'whee',
  },
  bridge: { sound: 'knock' },
  windchime: {
    base: windchimeBase,
    parts: [{ src: windchimeChime, pivot: [62.6, 20.3], motion: 'chime' }],
    poke: 'ring',
    sound: 'chime',
  },
  owl: {
    base: owlBase,
    parts: [{ src: owlBody, pivot: [45, 53], motion: 'rock' }],
    poke: 'hop',
    sound: 'hoot',
  },
  pond: { water: [[42, 63, 13], [60, 70, 11]], sound: 'bloop' },
  torii: { sound: 'ting' },
  bunnies: { breathes: true, poke: 'hop', sound: 'boing' },
  teahouse: {
    base: teahouseBase,
    parts: [{ src: teahouseLantern, pivot: [83.6, 44.6], motion: 'dangle', light: [84, 54, 22] }],
    lights: [[33, 60, 24]],
    fireflies: true,
    sound: 'lantern',
  },
  treehouse: { bends: true, sound: 'rustle' },
  basin: { water: [[56, 57, 10]], sound: 'bloop' },
  pagoda: { sound: 'ting' },
  well: { sound: 'bloop' },
  statue: { breathes: true, poke: 'hop', sound: 'ting' },
}

export function motionFor(rewardId) {
  return REWARD_MOTION[rewardId] ?? {}
}
