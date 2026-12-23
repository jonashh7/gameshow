import { expect, it } from 'vitest'
import { introTurn } from './wheelIntroTurn'

it('drejer kun fremad og ender, hvor hjulspillet begynder', () => {
  const turns = Array.from({ length: 200 }, (_, i) => introTurn(i / 10, 0.07))
  expect(turns.every((t, i) => i === 0 || t >= turns[i - 1])).toBe(true)
  expect(introTurn(4, 0.07)).toBe(introTurn(-1, 0.07))
  expect(turns.at(-1)).toBeCloseTo(0.07, 10)
})
