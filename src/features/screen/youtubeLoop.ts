/** Pusterum mellem gentagelserne, så man kan høre, hvor udsnittet begynder. */
export const LOOP_GAP_MS = 450
/** Tid til at en gammel afspilning når at stoppe, før et nyt udsnit begynder. */
const SETTLE_MS = 150
/** Står sangen stille så længe, bedes YouTube om at spille igen. */
const RETRY_MS = 3000
/** Er sangen sat på pause midt i udsnittet, uden at vi bad om det, skal den hurtigt i gang igen. */
const RESUME_MS = 300
/** Hjælper det ikke så mange gange i træk, spoles der også tilbage. */
const RETRIES_BEFORE_REWIND = 3
/** Hører vi slet intet fra YouTube, tælles udsnittet fra her. */
const SILENT_MS = 2500
/** YouTube melder sangens tid cirka hvert kvarte sekund. Mangler der mere end det her, har sangen hakket undervejs. */
const REPORT_S = 0.6
/** Så meget må sangens tid afvige fra det mulige, før meldingen regnes for gammel. */
const SLACK_S = 0.6

const ENDED = 0
const PLAYING = 1
const PAUSED = 2
const BUFFERING = 3

export type YouTubeInfo = { state?: number; time?: number }
type Command = (func: string, args?: unknown[]) => void

/**
 * Spiller et kort udsnit i loop. Udsnittet måles på sangens egen tid: YouTube kan melde "spiller"
 * og alligevel stå stille et øjeblik, med eller uden at melde, at der hentes data.
 */
export function startSnippetLoop(cmd: Command, start: number, seconds: number) {
  const end = start + seconds
  let phase: 'gap' | 'starting' | 'playing' = 'gap'
  let heard = false
  let playedAt = 0
  let retries = 0
  /** Sangens tid ved seneste melding i denne gentagelse. */
  let lastTime: number | undefined
  /** Seneste tid, der ikke kan passe med gentagelsen. */
  let strayTime: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const wait = (ms: number, then: () => void) => {
    clearTimeout(timer)
    timer = setTimeout(then, Math.max(0, ms))
  }

  const play = () => {
    playedAt = Date.now()
    retries = 0
    lastTime = undefined
    strayTime = undefined
    cmd('playVideo')
    waitForSound()
  }

  const waitForSound = (ms = RETRY_MS) => {
    phase = 'starting'
    // Uden et eneste svar fra YouTube må uret klare det.
    if (!heard) return wait(SILENT_MS, begin)
    wait(ms, () => {
      if (++retries >= RETRIES_BEFORE_REWIND) return rewind()
      cmd('playVideo')
      waitForSound()
    })
  }

  const begin = () => {
    phase = 'playing'
    wait(seconds * 1000, reachedEnd)
  }

  /** Uret siger, at udsnittet er slut. Er sangen selv bagud, får den lov at spille færdig. */
  const reachedEnd = () => {
    if (lastTime !== undefined && end - lastTime > REPORT_S) waitForSound()
    else rewind()
  }

  const rewind = () => {
    phase = 'gap'
    cmd('pauseVideo')
    // Spol tilbage med det samme, så starten er hentet, når næste gentagelse begynder.
    cmd('seekTo', [start, true])
    wait(LOOP_GAP_MS, play)
  }

  cmd('pauseVideo')
  wait(SETTLE_MS, () => {
    cmd('seekTo', [start, true])
    play()
  })

  return {
    info({ state, time }: YouTubeInfo) {
      if (!heard) {
        heard = true
        // Nu ved vi, at YouTube svarer, så uret skal ikke længere gætte.
        if (phase === 'starting') waitForSound()
      }
      if (phase === 'gap') return
      if (state === ENDED) return rewind()

      if (time !== undefined && (time < start - SLACK_S || time > start + (Date.now() - playedAt) / 1000 + SLACK_S)) {
        // Én enkelt er en gammel melding. Bliver sangen ved derude, gik spolingen tabt.
        if (strayTime !== undefined && time > strayTime) return rewind()
        strayTime = time
        time = undefined
      }
      const moving = time !== undefined && lastTime !== undefined && time > lastTime
      if (time !== undefined) lastTime = time
      if (moving && time! >= end) return rewind()

      if (state === BUFFERING || state === PAUSED) {
        if (phase === 'playing') waitForSound(state === PAUSED ? RESUME_MS : RETRY_MS)
        return
      }
      if (phase === 'starting' && (state === PLAYING || (moving && time! > start))) begin()
      if (phase === 'playing' && time !== undefined && time < end) {
        if (moving) retries = 0
        wait((end - time) * 1000, reachedEnd)
      }
    },
    stop: () => clearTimeout(timer),
  }
}

/**
 * Spiller sangen lige igennem, fra `start` når `fresh` er sat, ellers videre fra pausen.
 * Går den i stå, bedes YouTube om at spille videre uden at spole. Kun med `repeat` begynder den forfra.
 */
export function startSong(cmd: Command, { start, fresh, repeat }: { start: number; fresh: boolean; repeat: boolean }) {
  let lastTime: number | undefined
  let movedAt = Date.now()
  let ended = false

  const fromStart = () => {
    cmd('seekTo', [start, true])
    cmd('playVideo')
  }
  if (fresh) fromStart()
  else cmd('playVideo')

  const watch = setInterval(() => {
    if (ended || Date.now() - movedAt < RETRY_MS) return
    movedAt = Date.now()
    cmd('playVideo')
  }, 500)

  return {
    info({ state, time }: YouTubeInfo) {
      if (time !== undefined && time !== lastTime) {
        lastTime = time
        movedAt = Date.now()
      }
      if (state === PLAYING) ended = false
      if (state !== ENDED || ended) return
      if (repeat) return fromStart()
      ended = true
    },
    stop: () => clearInterval(watch),
  }
}

/** Er sangen ikke klar efter så længe, opgives det at gøre den klar på forhånd. */
const PRIME_MAX_MS = 60_000

/**
 * Gør sangen klar, mens hosten læser op: YouTube henter først lyden, når der spilles, så den spilles kort uden lyd,
 * til den er i gang, og stilles tilbage til start. `stop` slår altid lyden til igen.
 */
export function primeSong(cmd: Command, start: number) {
  let first: number | undefined
  let ready = false
  const done = () => {
    if (ready) return
    ready = true
    clearTimeout(giveUp)
    cmd('pauseVideo')
    cmd('seekTo', [start, true])
  }
  const giveUp = setTimeout(done, PRIME_MAX_MS)
  cmd('mute')
  cmd('seekTo', [start, true])
  cmd('playVideo')
  return {
    info({ time }: YouTubeInfo) {
      if (time === undefined || ready) return
      first ??= time
      if (time > first && time > start) done()
    },
    stop: () => {
      clearTimeout(giveUp)
      cmd('unMute')
    },
  }
}
