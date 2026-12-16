import { expect, it } from 'vitest'
import { GARDEN_ART } from './gardenArt.js'
import { REWARDS } from './rewards.js'

it('has a picture for every garden reward', () => {
  for (const reward of REWARDS) expect(GARDEN_ART[reward.id], reward.id).toBeTruthy()
  expect(Object.keys(GARDEN_ART)).toHaveLength(REWARDS.length)
})
