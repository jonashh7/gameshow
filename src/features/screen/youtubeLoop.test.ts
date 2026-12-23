import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startSnippetLoop } from './youtubeLoop'

describe('startSnippetLoop', () => {
  let log: string[]
  const cmd = (f: string) => void log.push(f)
  const count = (f: string) => log.filter((x) => x === f).length
  beforeEach(() => {
    vi.useFakeTimers()
    log = []
  })
  afterEach(() => vi.useRealTimers())

  /** Kører frem til første afspilning og tømmer loggen. */
  const begin = (seconds: number) => {
    const loop = startSnippetLoop(cmd, 40, seconds)
    vi.advanceTimersByTime(150)
    expect(log).toEqual(['pauseVideo', 'seekTo', 'playVideo'])
    log = []
    return loop
  }

  it('spiller udsnittet, spoler tilbage og begynder igen', () => {
    const loop = begin(1)
    loop.info({ state: 1 })
    vi.advanceTimersByTime(999)
    expect(log).toEqual([])
    vi.advanceTimersByTime(1)
    expect(log).toEqual(['pauseVideo', 'seekTo'])
    vi.advanceTimersByTime(450)
    expect(log.at(-1)).toBe('playVideo')
  })

  it('tæller ikke tid, hvor YouTube henter data', () => {
    const loop = begin(1)
    loop.info({ state: 1 })
    vi.advanceTimersByTime(100)
    loop.info({ state: 3 })
    vi.advanceTimersByTime(2000)
    expect(count('pauseVideo')).toBe(0)
    loop.info({ state: 1, time: 40 })
    vi.advanceTimersByTime(990)
    expect(count('pauseVideo')).toBe(0)
    vi.advanceTimersByTime(10)
    expect(count('pauseVideo')).toBe(1)
  })

  it('retter sig efter sangens egen tid', () => {
    const loop = begin(3)
    loop.info({ state: 1 })
    vi.advanceTimersByTime(1000)
    loop.info({ time: 40.4 })
    vi.advanceTimersByTime(2590)
    expect(count('pauseVideo')).toBe(0)
    vi.advanceTimersByTime(20)
    expect(count('pauseVideo')).toBe(1)
  })

  it('ignorerer en gammel tid fra forrige gentagelse', () => {
    const loop = begin(1)
    loop.info({ state: 1, time: 40.95 })
    vi.advanceTimersByTime(900)
    expect(count('pauseVideo')).toBe(0)
  })

  it('prøver igen, når afspilningen ikke går i gang, og afbryder ikke', () => {
    const loop = begin(1)
    loop.info({ state: 3 })
    vi.advanceTimersByTime(6100)
    expect(count('playVideo')).toBeGreaterThan(0)
    expect(count('pauseVideo')).toBe(0)
  })

  it('looper også uden svar fra YouTube og stopper helt', () => {
    const loop = begin(1)
    vi.advanceTimersByTime(3500)
    expect(count('pauseVideo')).toBe(1)
    loop.stop()
    vi.advanceTimersByTime(10000)
    expect(count('playVideo')).toBe(0)
  })
})
