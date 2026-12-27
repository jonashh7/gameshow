import { audioContext, isSilent } from './sound'

export const FINALE_LOOP_SRC = `${import.meta.env.BASE_URL}audio/finale-loop.mp3`

// Tider i sangen. Skal passe med scripts/make-finale-loop.py.
/** Loopet er sangens sidste fire takter uden vokal, fra START og LOOP_SECONDS frem. Filen har PAD ekstra i hver ende. */
const START = 33.923
export const LOOP_SECONDS = 6.746
const PAD = 0.5
/** Her, i det stille stykke lige før slutslaget, overtager loopet lyden fra videoen. Begge spiller det samme, så skiftet ikke høres. */
export const TAKE_OVER = 39.45
const CROSSFADE = 0.2
/** Slutslaget. Herefter falder loopet stille og roligt til et niveau, man kan tale hen over. */
const LAST_HIT = START + LOOP_SECONDS
const TALK_LEVEL = 0.16
/** Kom skærmen først til bagefter (genindlæst), begynder loopet, når sangen ville have været slut. */
const SONG_SECONDS = 42.4

/** Hvor i filen et sted i sangen ligger. Efter slutslaget fortsætter den forfra i loopet. */
export const loopOffset = (songTime: number) => PAD + ((((songTime - START) % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS)

/**
 * Lader finalesangen køre videre uden sang, mens hosten forklarer reglerne.
 * `song` finder det element, der spiller sangen (videoen eller lyden i den tegnede udgave). `volume` er 0-2, hvor 1 er normal.
 */
export function startFinaleLoop(song: () => HTMLMediaElement | null | undefined, startedAt: number, volume: number) {
  let buffer: AudioBuffer | null = null
  let src: AudioBufferSourceNode | null = null
  let gain: GainNode | null = null
  let easedAt = 0
  let stopped = false
  let frame = 0
  if (isSilent()) return { setVolume: () => {}, stop: () => {} }

  void fetch(FINALE_LOOP_SRC)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
    .then((file) => audioContext().decodeAudioData(file))
    .then((b) => (buffer = b))
    .catch(() => {}) // uden loopet slutter sangen bare, som den plejer

  const play = (at: number, songTime: number) => {
    const ctx = audioContext()
    gain = ctx.createGain()
    src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.loopStart = PAD
    src.loopEnd = PAD + LOOP_SECONDS
    src.connect(gain).connect(ctx.destination)
    src.start(at, loopOffset(songTime))
  }

  const check = () => {
    if (src || !buffer || volume === 0) return
    const ctx = audioContext()
    if (ctx.state !== 'running') return void ctx.resume()
    const el = song()
    const playing = !!el && !el.paused && !el.ended
    const left = playing ? TAKE_OVER - el.currentTime : 0
    if (playing && left > 0) {
      if (left > 0.4) return
      // Videoens tid er det, der høres lige nu. Loopet skal derfor sættes i gang lidt før, så det høres samtidig.
      const at = Math.max(ctx.currentTime, ctx.currentTime + left - (ctx.outputLatency || 0))
      play(at, TAKE_OVER)
      gain!.gain.setValueAtTime(0, at)
      gain!.gain.linearRampToValueAtTime(1, at + CROSSFADE)
      easedAt = at + LAST_HIT - TAKE_OVER
      gain!.gain.setTargetAtTime(TALK_LEVEL * volume, easedAt, 2)
      const fade = () => {
        el.volume = Math.min(1, Math.max(0, 1 - (el.currentTime - TAKE_OVER) / CROSSFADE))
        if (el.volume > 0 && !el.ended && !stopped) frame = requestAnimationFrame(fade)
      }
      fade()
    } else if (el?.ended || (!playing && Date.now() - startedAt > SONG_SECONDS * 1000)) {
      play(ctx.currentTime, START)
      gain!.gain.setValueAtTime(0, ctx.currentTime)
      gain!.gain.setTargetAtTime(TALK_LEVEL * volume, ctx.currentTime, 0.5)
    }
  }
  const timer = setInterval(check, 100)

  return {
    setVolume(v: number) {
      if (v === volume) return
      volume = v
      if (!gain) return
      const now = audioContext().currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(TALK_LEVEL * v, now, 0.25)
    },
    stop() {
      stopped = true
      clearInterval(timer)
      cancelAnimationFrame(frame)
      if (!gain || !src) return
      const now = audioContext().currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, 0.15)
      src.stop(now + 1)
    },
  }
}
