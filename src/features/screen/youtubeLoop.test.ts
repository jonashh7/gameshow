import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { primeSong, startSnippetLoop, startSong } from './youtubeLoop'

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
    vi.advanceTimersByTime(500)
    loop.info({ time: 40.5 })
    vi.advanceTimersByTime(490)
    expect(count('pauseVideo')).toBe(0)
    vi.advanceTimersByTime(10)
    expect(count('pauseVideo')).toBe(1)
  })

  it('retter sig efter sangens egen tid', () => {
    const loop = begin(3)
    loop.info({ state: 1 })
    vi.advanceTimersByTime(1000)
    loop.info({ time: 40.4 })
    vi.advanceTimersByTime(2100)
    loop.info({ time: 42.5 })
    vi.advanceTimersByTime(490)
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

  it('klipper ikke udsnittet, når sangen hakker uden at sige det', () => {
    const loop = begin(3)
    loop.info({ state: 1, time: 40 })
    vi.advanceTimersByTime(300)
    loop.info({ time: 40.3 })
    vi.advanceTimersByTime(2900) // sangen står stille imens
    expect(count('pauseVideo')).toBe(0)
    loop.info({ time: 40.5 })
    loop.info({ time: 40.8 })
    vi.advanceTimersByTime(2190)
    expect(count('pauseVideo')).toBe(0)
  })

  it('kommer hurtigt i gang igen efter en pause, ingen bad om', () => {
    const loop = begin(3)
    loop.info({ state: 1, time: 40 })
    loop.info({ state: 2, time: 40.5 })
    vi.advanceTimersByTime(300)
    expect(log).toEqual(['playVideo'])
  })

  it('henter sangen tilbage, hvis den er løbet forbi udsnittet', () => {
    const loop = begin(1)
    loop.info({ state: 3 })
    for (let t = 90; t < 91; t += 0.25) {
      vi.advanceTimersByTime(250)
      loop.info({ time: t })
    }
    expect(count('seekTo')).toBeGreaterThan(0)
  })

  it('spoler tilbage, hvis YouTube bliver ved med at stå stille', () => {
    const loop = begin(1)
    loop.info({ state: 2, time: 40 })
    vi.advanceTimersByTime(9100)
    expect(count('seekTo')).toBe(1)
  })
})

describe('startSong', () => {
  let log: string[]
  const cmd = (f: string) => void log.push(f)
  beforeEach(() => {
    vi.useFakeTimers()
    log = []
  })
  afterEach(() => vi.useRealTimers())

  /** Spiller `seconds` sekunder med en melding hvert kvarte sekund. */
  const run = (song: ReturnType<typeof startSong>, from: number, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.25) {
      vi.advanceTimersByTime(250)
      song.info({ time: from + t })
    }
  }

  it('spiller lige igennem og stopper, når sangen er slut', () => {
    const song = startSong(cmd, { start: 0, fresh: true, repeat: false })
    song.info({ state: 1 })
    run(song, 0, 60)
    song.info({ state: 0 })
    vi.advanceTimersByTime(20000)
    expect(log).toEqual(['seekTo', 'playVideo'])
    song.stop()
  })

  it('fortsætter efter en pause uden at spole', () => {
    startSong(cmd, { start: 0, fresh: false, repeat: false }).stop()
    expect(log).toEqual(['playVideo'])
  })

  it('beder YouTube spille videre, hvis sangen går i stå, men spoler ikke', () => {
    const song = startSong(cmd, { start: 0, fresh: true, repeat: false })
    run(song, 0, 5)
    log = []
    vi.advanceTimersByTime(3500)
    expect(log).toEqual(['playVideo'])
    song.stop()
  })

  it('begynder kun forfra, når sangen skal gentages', () => {
    const song = startSong(cmd, { start: 12, fresh: true, repeat: true })
    log = []
    song.info({ state: 0 })
    expect(log).toEqual(['seekTo', 'playVideo'])
    song.stop()
  })
})

describe('primeSong', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('henter sangen uden lyd, stiller den til start og slår lyden til igen', () => {
    const log: string[] = []
    const prime = primeSong((f) => void log.push(f), 0)
    prime.info({ state: 1, time: 0 }) // f.eks. en reklame: sangen står stille
    vi.advanceTimersByTime(20_000)
    prime.info({ time: 0 })
    expect(log).toEqual(['mute', 'seekTo', 'playVideo'])
    prime.info({ time: 0.3 })
    expect(log.slice(3)).toEqual(['pauseVideo', 'seekTo'])
    prime.stop()
    vi.advanceTimersByTime(100_000)
    expect(log.slice(5)).toEqual(['unMute'])
  })

  it('slår også lyden til, hvis der trykkes afspil, før sangen er klar', () => {
    const log: string[] = []
    primeSong((f) => void log.push(f), 12).stop()
    expect(log.at(-1)).toBe('unMute')
  })
})
