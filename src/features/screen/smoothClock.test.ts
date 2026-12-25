import { expect, it } from 'vitest'
import { smoothClock } from './smoothClock'

const FRAME = 1000 / 144

it('udjævner lydens små ryk', () => {
  const clock = smoothClock()
  let last = clock(0, 0)
  for (let i = 1; i < 500; i++) {
    const real = (i * FRAME) / 1000
    const t = clock(real + (i % 3) * 0.001, i * FRAME)
    expect(t - last).toBeGreaterThan(0.0065)
    expect(t - last).toBeLessThan(0.0074)
    expect(Math.abs(t - real)).toBeLessThan(0.004)
    last = t
  }
})

it('springer til lyden, når de er langt fra hinanden, eller billedet har stået stille', () => {
  const clock = smoothClock()
  clock(0, 0)
  expect(clock(2, FRAME)).toBe(2)
  expect(clock(2.5, FRAME + 500)).toBe(2.5)
})
