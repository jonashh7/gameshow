import { describe, expect, it } from 'vitest'
import { NEWS } from '../../core/music'
import track from '../../core/newsMouth.json'
import { mouthAt } from './newsMouth'

describe('nyhedsværtens mund', () => {
  it('er lukket før og efter oplæsningen', () => {
    expect(mouthAt(0).open).toBe(0)
    expect(mouthAt(NEWS.seconds + 60).open).toBe(0)
  })
  it.runIf(NEWS.voice)('ligger i rækkefølge inden for lyden og bevæger sig i hver sætning', () => {
    const at = track.map(([t]) => Number(t))
    expect(at).toEqual([...at].sort((a, b) => a - b))
    expect(at.at(-1)).toBeLessThan(NEWS.seconds)
    for (const line of NEWS.lines) expect(Math.max(...Array.from({ length: 20 }, (_, i) => mouthAt(line.at + i * 0.04).open))).toBeGreaterThan(12)
  })
})
