import { describe, expect, it } from 'vitest'
import type { LiveMap } from './content'
import { musicLevel, NEWS, NEWS_AT, VIDEO_SECONDS, WHEEL_INTRO_SECONDS } from './music'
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
  it('leaves the sound to the VAR check', () => {
    for (const scene of ['var', 'var-medhold', 'var-afvist'] as const) expect(musicLevel(live({ scene }), 0).level).toBe(0)
  })
  it('is silent on the board only while the wheel song plays', () => {
    const map: LiveMap = { kind: 'map', roundId: '', stops: [], from: 1, at: 1.5, startedAt: 1000, surprise: { place: 1.5, title: 'x' } }
    const end = 1000 + WHEEL_INTRO_SECONDS * 1000
    expect(musicLevel(live({ scene: 'content', content: map }), 2000)).toEqual({ level: 0, recheckAt: end })
    expect(musicLevel(live({ scene: 'content', content: map }), end).level).toBe(1)
    expect(musicLevel(live({ scene: 'content', content: { ...map, from: 1.5, at: 2 } }), 2000).level).toBe(1)
  })
  it('is silent while a round jingle plays', () => {
    const intro = { kind: 'round-intro' as const, roundId: 'r', number: 1, title: 'x', subtitle: '', video: 'kort-sagt', startedAt: 1000 }
    const end = 1000 + VIDEO_SECONDS['kort-sagt'] * 1000
    expect(musicLevel(live({ scene: 'content', content: intro }), 2000)).toEqual({ level: 0, recheckAt: end })
    expect(musicLevel(live({ scene: 'content', content: intro }), end).level).toBe(1)
  })
  it('stays silent after the finale video, whose own song goes on in a loop', () => {
    const intro = { kind: 'round-intro' as const, roundId: 'r', number: 7, title: 'x', subtitle: '', video: 'finale', startedAt: 1000 }
    expect(musicLevel(live({ scene: 'content', content: intro }), 1000 + 300_000)).toEqual({ level: 0, recheckAt: null })
  })
  it('stays silent through breaking news, however long the voice is', () => {
    const intro = { kind: 'round-intro' as const, roundId: 'r', number: 1, title: 'x', subtitle: '', video: 'aftraekker', startedAt: 1000, news: true as const }
    const end = 1000 + (NEWS_AT + NEWS.seconds) * 1000
    expect(musicLevel(live({ scene: 'content', content: intro }), 1000 + NEWS_AT * 1000)).toEqual({ level: 0, recheckAt: end })
    expect(musicLevel(live({ scene: 'content', content: intro }), end).level).toBe(1)
  })
  it('has the news lines in order inside the sound', () => {
    const at = [0, ...NEWS.lines.map((l) => l.at), NEWS.seconds]
    expect(at).toEqual([...at].sort((a, b) => a - b))
  })
  it('waits for the intro and winner song to finish', () => {
    expect(musicLevel(live({ scene: 'intro', introStartedAt: 1000 }), 2000)).toEqual({ level: 0, recheckAt: 25000 })
    expect(musicLevel(live({ scene: 'intro', introStartedAt: 1000 }), 25000).level).toBe(1)
    expect(musicLevel(live({ scene: 'winner', winnerAt: 0 }), 5000)).toEqual({ level: 0, recheckAt: 24500 })
  })
})
