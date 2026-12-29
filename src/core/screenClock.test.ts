import { describe, expect, it } from 'vitest'
import { createScreenClock } from './screenClock'
import { initialLive, type LiveState } from './types'

const intro = (introStartedAt: number): LiveState => ({ ...initialLive(), isLive: true, scene: 'intro', introStartedAt })

describe('createScreenClock', () => {
  it('starter introen fra begyndelsen, selvom telefonens ur går forkert', () => {
    for (const skew of [-20_000, -900, 0, 1500, 5000]) {
      const screen = createScreenClock(() => 1_000_000 + skew)
      expect(screen(intro(1_000_000), true).introStartedAt).toBe(1_000_000 + skew)
    }
  })
  it('bruger hostens tidspunkt, når skærmen lige er åbnet', () => {
    expect(createScreenClock(() => 1_010_000)(intro(1_000_000), false).introStartedAt).toBe(1_000_000)
  })
  it('klipper aldrig begyndelsen af, selvom beskeden er længe om at komme frem', () => {
    let now = 1_000_200
    const screen = createScreenClock(() => now)
    screen(intro(1_000_000), true)
    now = 2_006_000
    expect(screen(intro(2_000_000), true).introStartedAt).toBe(2_006_000)
    // Den lange ventetid må ikke huskes som en forskel på urene.
    expect(screen(intro(1_900_000), false).introStartedAt).toBe(1_900_200)
  })
  it('lader en intro, der er sprunget frem i, begynde et stykke inde', () => {
    expect(createScreenClock(() => 1_008_800)(intro(1_000_000), true).introStartedAt).toBe(1_000_000)
  })
  it('flytter aldrig et tidspunkt, den har oversat', () => {
    let now = 1_001_000
    const screen = createScreenClock(() => now)
    const first = screen(intro(1_000_000), true).introStartedAt
    now = 1_500_000
    screen(intro(1_500_000), true)
    expect(screen({ ...intro(1_000_000), version: 9 }, true).introStartedAt).toBe(first)
  })
})
