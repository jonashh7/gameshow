/**
 * Lydeffekter. Laves i browseren, så den også virker uden internet. Klikket på "fuldskærm og lyd" låser op for den.
 */

let ctx: AudioContext | null = null
function beep(freq: number, seconds: number, type: OscillatorType, volume: number, delay = 0) {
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
    osc.connect(gain).connect(ctx.destination)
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
