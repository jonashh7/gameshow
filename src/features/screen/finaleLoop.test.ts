import { expect, it } from 'vitest'
import { LOOP_SECONDS, loopOffset, TAKE_OVER } from './finaleLoop'

it('finds the same spot in the loop as in the song, and wraps after the last hit', () => {
  expect(loopOffset(33.923)).toBeCloseTo(0.5)
  expect(loopOffset(TAKE_OVER)).toBeCloseTo(0.5 + TAKE_OVER - 33.923)
  expect(loopOffset(34 + LOOP_SECONDS)).toBeCloseTo(loopOffset(34))
})
