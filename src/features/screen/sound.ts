/**
 * Lydeffekter. Laves i browseren, så den også virker uden internet. Klikket på "fuldskærm og lyd" låser op for den.
 */

let ctx: AudioContext | null = null

export const audioContext = () => (ctx ??= new AudioContext())

function beep(freq: number, seconds: number, type: OscillatorType, volume: number, delay = 0, out?: AudioNode) {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    const at = ctx.currentTime + delay
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds)
    osc.connect(gain).connect(out ?? ctx.destination)
    osc.start(at)
    osc.stop(at + seconds)
  } catch {
    /* uden lyd virker resten stadig */
  }
}
export const tick = () => beep(880, 0.15, 'square', 0.15)
export const horn = () => {
  beep(155, 1.3, 'sawtooth', 0.35)
  beep(196, 1.3, 'sawtooth', 0.35)
}

// Lykkehjulet
export const wheelTick = () => beep(1300, 0.04, 'triangle', 0.25)
export const fanfare = () => {
  ;[523, 659, 784].forEach((f, i) => beep(f, 0.22, 'square', 0.14, i * 0.12))
  ;[523, 659, 784, 1047].forEach((f) => beep(f, 1, 'square', 0.09, 0.38))
}
export const sadTrombone = () => [311, 294, 277, 262].forEach((f, i) => beep(f, i === 3 ? 1.1 : 0.32, 'sawtooth', 0.2, i * 0.33))
export const clink = () => [2100, 2800, 2350].forEach((f, i) => beep(f, 0.9, 'sine', 0.2, i * 0.16))
export const powerUp = () => [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, 0.18, 'square', 0.12, i * 0.07))

// Vinderfejringen

/** Kort støjslag: lilletromme eller fyrværkeribrag, alt efter tonehøjde og længde. */
function noise(cutoff: number, seconds: number, volume: number, delay = 0, out?: AudioNode) {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const at = ctx.currentTime + delay
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds)
    src.connect(filter).connect(gain).connect(out ?? ctx.destination)
    src.start(at)
  } catch {
    /* uden lyd virker resten stadig */
  }
}

export const bang = () => noise(500, 0.9, 0.35)

// Lydene til svar og point er indspillet i introsangens toneart og tempo. De ligger i public/audio/fx/.

export type Fx = 'ringklokke' | 'ring-kamp' | 'ring-fald' | 'ring-slam' | 'rigtigt' | 'forkert' | 'minus' | 'afsloer' | 'foering' | 'champagne-ryst' | 'champagne-pfft' | 'champagne-prop' | 'champagne-bang' | 'foto' | 'tremmer' | 'var-tjek' | 'var-medhold' | 'var-afvist' | VarVoice
/** Speakerens stemme til VAR-tjekket. Skærmen virker også uden. */
export type VarVoice = 'var-tjek-stemme' | 'var-medhold-stemme' | 'var-afvist-stemme'
/** Stemmefilerne, der ligger i public/audio/fx/. */
const VAR_VOICES: VarVoice[] = ['var-tjek-stemme', 'var-medhold-stemme', 'var-afvist-stemme']
const FX: Fx[] = ['ringklokke', 'ring-kamp', 'ring-fald', 'ring-slam', 'rigtigt', 'forkert', 'minus', 'afsloer', 'foering', 'champagne-ryst', 'champagne-pfft', 'champagne-prop', 'champagne-bang', 'foto', 'tremmer', 'var-tjek', 'var-medhold', 'var-afvist', ...VAR_VOICES]
const buffers = new Map<Fx, AudioBuffer>()

/** Hentes, når skærmen åbnes, så lydene er klar og virker, selv hvis nettet ryger. */
export async function loadFx() {
  try {
    ctx ??= new AudioContext()
    const c = ctx
    await Promise.all(
      FX.filter((name) => !buffers.has(name)).map(async (name) => {
        const res = await fetch(`${import.meta.env.BASE_URL}audio/fx/${name}.mp3`)
        if (res.ok) buffers.set(name, await c.decodeAudioData(await res.arrayBuffer()))
      }),
    )
  } catch {
    /* uden lyd virker resten stadig */
  }
}

/** `offset` er sekunder inde i lyden. */
export function playFx(name: Fx, offset = 0) {
  const buffer = buffers.get(name)
  if (!ctx || !buffer || offset >= buffer.duration) return
  void ctx.resume()
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(ctx.destination)
  src.start(0, offset)
}

/** Skal passe med scripts/make-var-sounds.py: åbningen, og derefter fire takter ved 120 BPM, der gentages. */
const VAR_LOOP_AT = 2.5
const VAR_LOOP_SECONDS = 8
/** Stemmen begynder, når fløjten er færdig. LINE_2_AT og RULINGS i VarScene.tsx følger med. */
const VAR_VOICE_AT = { tjek: 1, medhold: 0.7, afvist: 0.9 }

/** Lyden til VAR-tjekket: spændingsmusik i loop, mens dommeren kigger, eller afgørelsen. Musikken dæmpes under stemmen; afgørelsernes lyde er lavet, så de passer ind mellem ordene. Returnerer stop. */
export function startVarSound(part: keyof typeof VAR_VOICE_AT): () => void {
  const buffer = buffers.get(`var-${part}`)
  if (!ctx || !buffer) return () => {}
  const c = ctx
  void c.resume()
  const now = c.currentTime
  const out = c.createGain()
  out.connect(c.destination)
  const music = c.createGain()
  music.connect(out)
  const src = c.createBufferSource()
  src.buffer = buffer
  if (part === 'tjek') Object.assign(src, { loop: true, loopStart: VAR_LOOP_AT, loopEnd: VAR_LOOP_AT + VAR_LOOP_SECONDS })
  src.connect(music)
  src.start(now)
  const sources = [src]
  const voice = buffers.get(`var-${part}-stemme`)
  if (voice) {
    const speak = c.createBufferSource()
    speak.buffer = voice
    speak.connect(out)
    const at = now + VAR_VOICE_AT[part]
    speak.start(at)
    if (part === 'tjek') {
      music.gain.setTargetAtTime(0.35, at - 0.2, 0.1)
      music.gain.setTargetAtTime(1, at + voice.duration, 0.4)
    }
    sources.push(speak)
  }
  return () => {
    out.gain.setTargetAtTime(0, c.currentTime, 0.08)
    for (const s of sources) s.stop(c.currentTime + 0.6)
  }
}

// Baggrundsmusikken. Looper og fader: hurtigt ned, når noget andet skal høres, og langsomt op igen.

const MUSIC_VOLUME = 0.22
/** Skal passe med scripts/make-bed.py: 16 takter ved 118 BPM, med et halvt sekund ekstra i hver ende. */
const LOOP_SECONDS = (16 * 4 * 60) / 118
let music: GainNode | null = null
let musicTarget = 0

export function setMusicLevel(level: number) {
  const up = level > musicTarget
  musicTarget = level
  if (!ctx || !music) return
  music.gain.cancelScheduledValues(ctx.currentTime)
  music.gain.setTargetAtTime(level * MUSIC_VOLUME, ctx.currentTime, up ? 1.2 : 0.25)
}

export function startMusic() {
  let src: AudioBufferSourceNode | null = null
  let stopped = false
  void (async () => {
    try {
      ctx ??= new AudioContext()
      const res = await fetch(`${import.meta.env.BASE_URL}audio/baggrund.mp3`)
      if (!res.ok) return
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
      if (stopped) return
      music = ctx.createGain()
      music.gain.value = 0
      src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.loopStart = 0.5
      src.loopEnd = 0.5 + LOOP_SECONDS
      src.connect(music).connect(ctx.destination)
      src.start(0, 0.5)
      const target = musicTarget
      musicTarget = 0
      setMusicLevel(target)
    } catch {
      /* uden lyd virker resten stadig */
    }
  })()
  return () => {
    stopped = true
    src?.stop()
    music?.disconnect()
    music = null
  }
}

/** Browseren kræver et klik, før der må komme lyd. */
export const unlockSound = () => void ctx?.resume()

// Neonbjælkerne lytter med på sangen.

/** Et lydelement kan kun kobles til én gang, så koblingen huskes. */
const analysers = new WeakMap<HTMLMediaElement, AnalyserNode>()

/**
 * Lader neonbjælkerne følge lyden fra elementet. Kun til filer, siden må læse; andre ville blive tavse.
 * Er lyden ikke låst op endnu, giver den null og rører ikke elementet, så sangen under alle omstændigheder kan høres.
 */
export function listenTo(el: HTMLMediaElement): AnalyserNode | null {
  const known = analysers.get(el)
  if (known) return known
  try {
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') {
      void ctx.resume()
      return null
    }
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 4096
    analyser.smoothingTimeConstant = 0.5
    analyser.minDecibels = -80
    analyser.maxDecibels = -15
    const src = ctx.createMediaElementSource(el)
    src.connect(ctx.destination)
    src.connect(analyser)
    analysers.set(el, analyser)
    return analyser
  } catch {
    return null
  }
}
