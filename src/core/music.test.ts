import { describe, expect, it } from 'vitest'
import { musicLevel } from './music'
import { initialLive, type LiveState } from './types'

const live = (patch: Partial<LiveState>): LiveState => ({ ...initialLive(), isLive: true, scene: 'scoreboard', ...patch })

describe('musicLevel', () => {
  it('plays on waiting screen, scoreboard and pause', () => {
    expect(musicLevel(initialLive(), 0).level).toBe(1)
    expect(musicLevel(live({}), 0).level).toBe(1)
    expect(musicLevel(live({ scene: 'pause' }), 0).level).toBe(1)
  })
  it('is silent on black screen and when switched off', () => {
    expect(musicLevel(live({ scene: 'black' }), 0).level).toBe(0)
    expect(musicLevel(live({ musicOff: true }), 0).level).toBe(0)
  })
  it('waits for the intro and winner song to finish', () => {
    expect(musicLevel(live({ scene: 'intro', introStartedAt: 1000 }), 2000)).toEqual({ level: 0, recheckAt: 25000 })
    expect(musicLevel(live({ scene: 'intro', introStartedAt: 1000 }), 25000).level).toBe(1)
    expect(musicLevel(live({ scene: 'winner', winnerAt: 0 }), 5000)).toEqual({ level: 0, recheckAt: 17000 })
  })
})
