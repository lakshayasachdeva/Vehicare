import { expect, test } from 'vitest'
import { fitWithin } from './images'

test.each([
  ['a wide photo', 4000, 3000, { width: 1600, height: 1200 }],
  ['a tall photo', 3000, 4000, { width: 1200, height: 1600 }],
  ['a small photo, left as it is', 800, 600, { width: 800, height: 600 }],
  ['a very thin photo', 10000, 1, { width: 1600, height: 1 }],
])('fits %s', (_, width, height, expected) => {
  expect(fitWithin(width, height, 1600)).toEqual(expected)
})
