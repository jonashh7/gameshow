/** Pusterum mellem gentagelserne, så man kan høre, hvor udsnittet begynder. */
export const LOOP_GAP_MS = 450
/** Tid til at en gammel afspilning når at stoppe, før et nyt udsnit begynder. */
const SETTLE_MS = 150
/** Går afspilningen ikke i gang, bedes YouTube om det igen. */
const RETRY_MS = 3000
/** Hører vi slet intet fra YouTube, tælles udsnittet fra her. */
const SILENT_MS = 2500
/** Så meget må sangens tid være foran uret, før meldingen regnes for gammel. */
const SLACK_S = 0.6

const ENDED = 0
const PLAYING = 1
const PAUSED = 2
const BUFFERING = 3

export type YouTubeInfo = { state?: number; time?: number }
type Command = (func: string, args?: unknown[]) => void

/**
 * Spiller et kort udsnit i loop. YouTube kan melde "spiller" og derefter hente data uden lyd,
 * så udsnittet måles på sangens egen tid og ikke kun på, hvornår den første melding kom.
 */
export function startSnippetLoop(cmd: Command, start: number, seconds: number) {
  const end = start + seconds
  let phase: 'gap' | 'starting' | 'playing' = 'gap'
  let heard = false
  let began = 0
  let lastTime: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const wait = (ms: number, then: () => void) => {
    clearTimeout(timer)
    timer = setTimeout(then, Math.max(0, ms))
  }

  const waitForSound = () => {
    phase = 'starting'
    lastTime = undefined
    wait(heard ? RETRY_MS : SILENT_MS, () => {
      if (!heard) return begin()
      cmd('playVideo')
      waitForSound()
    })
  }

  const begin = () => {
    phase = 'playing'
    began = Date.now()
    wait(seconds * 1000, finish)
  }

  const finish = () => {
    phase = 'gap'
    cmd('pauseVideo')
    // Spol tilbage med det samme, så starten er hentet, når næste gentagelse begynder.
    cmd('seekTo', [start, true])
    wait(LOOP_GAP_MS, () => {
      cmd('playVideo')
      waitForSound()
    })
  }

  cmd('pauseVideo')
  wait(SETTLE_MS, () => {
    cmd('seekTo', [start, true])
    cmd('playVideo')
    waitForSound()
  })

  return {
    info({ state, time }: YouTubeInfo) {
      heard = true
      if (phase === 'gap') return
      if (state === ENDED) return finish()
      if (state === BUFFERING || state === PAUSED) {
        if (phase === 'playing') waitForSound()
        return
      }
      if (phase === 'starting') {
        const moving = time !== undefined && lastTime !== undefined && time > lastTime && time > start && time < end
        if (time !== undefined) lastTime = time
        if (state === PLAYING || moving) begin()
      }
      if (phase !== 'playing' || time === undefined) return
      const played = (Date.now() - began) / 1000
      if (time < start - 0.1 || time > start + played + SLACK_S) return
      wait((end - time) * 1000, finish)
    },
    stop: () => clearTimeout(timer),
  }
}
