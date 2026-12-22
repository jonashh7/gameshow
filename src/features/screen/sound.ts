/**
 * Lydeffekter. Laves i browseren, så den også virker uden internet. Klikket på "fuldskærm og lyd" låser op for den.
 */

let ctx: AudioContext | null = null

/** Kontrolpanelets preview skal være lydløst. Kun skærmvinduet spiller lyd. */
let silent = false
export const setSilent = (v: boolean) => {
  silent = v
}

function beep(freq: number, seconds: number, type: OscillatorType, volume: number, delay = 0, out?: AudioNode) {
  if (silent) return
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
  if (silent) return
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

/** Alt, der spilles gennem en gruppe, kan stoppes på én gang, når scenen skifter. */
function group(play: (out: AudioNode) => void): () => void {
  if (silent) return () => {}
  try {
    ctx ??= new AudioContext()
    const master = ctx.createGain()
    master.connect(ctx.destination)
    play(master)
    return () => master.disconnect()
  } catch {
    return () => {}
  }
}

export const bang = () => noise(500, 0.9, 0.35)

/** Trommehvirvel, der vokser i `seconds` sekunder. */
export const drumroll = (seconds: number) =>
  group((out) => {
    for (let t = 0; t < seconds; t += 0.055) noise(2600, 0.09, 0.05 + 0.2 * (t / seconds), t, out)
  })

// Auld Lang Syne (folkemelodi): [frekvens, slag]
const [C4, D4, F4, G4, A4, C5, D5] = [262, 294, 349, 392, 440, 523, 587]
const AULD: [number, number][] = [
  [C4, 1], [F4, 1.5], [F4, 0.5], [F4, 1], [A4, 1], [G4, 1.5], [F4, 0.5], [G4, 1], [A4, 1], [F4, 1.5], [F4, 0.5], [A4, 1], [C5, 1], [D5, 3],
  [D5, 1], [C5, 1.5], [A4, 0.5], [A4, 1], [F4, 1], [G4, 1.5], [F4, 0.5], [G4, 1], [A4, 1], [F4, 1.5], [D4, 0.5], [D4, 1], [C4, 1], [F4, 4],
]

/** Brag og fanfare, og så nytårsmelodien som synth. */
export const victory = () =>
  group((out) => {
    noise(400, 1.6, 0.6, 0, out)
    ;[523, 523, 523, 698].forEach((f, i) => beep(f, 0.2, 'square', 0.13, i * 0.14, out))
    ;[349, 440, 523, 698].forEach((f) => beep(f, 1.6, 'square', 0.08, 0.56, out))
    let t = 2.4
    for (const [f, beats] of AULD) {
      const len = beats * 0.42
      beep(f * 2, len * 1.1, 'square', 0.07, t, out)
      beep(f, len * 1.1, 'sawtooth', 0.07, t, out)
      if (beats >= 1) noise(180, 0.2, 0.3, t, out)
      t += len
    }
  })

// Lydene til svar og point er indspillet i introsangens toneart og tempo. De ligger i public/audio/fx/.

export type Fx = 'rigtigt' | 'forkert' | 'minus' | 'afsloer'
const FX: Fx[] = ['rigtigt', 'forkert', 'minus', 'afsloer']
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

export function playFx(name: Fx) {
  const buffer = buffers.get(name)
  if (silent || !ctx || !buffer) return
  void ctx.resume()
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(ctx.destination)
  src.start()
}
