import { at, easeIn, type G, hit, mix, neon, ramp, YELLOW } from './draw'
import { BEAT, NAME, scene } from './stage'

const YES = '#39ff88'
const NO = '#ff3b5c'

/** Var det 2026?: flueben og kryds skiftes til at lyse, hurtigere og hurtigere, til de støder sammen. */
export function drawVarDet(g: G, t: number, title: string) {
  scene(g, t, title, YELLOW, () => {
    const named = t >= NAME
    // Et skift pr. slag i første takt og to i den næste
    const beats = t / BEAT
    const turn = beats < 4 ? Math.floor(beats) : Math.floor((beats - 4) * 2)
    const yes = named || turn % 2 === 0
    const no = named || turn % 2 === 1
    const flick = named ? 0 : hit(t, beats < 4 ? turn * BEAT : (4 + turn / 2) * BEAT, 0.3)
    const apart = named ? 260 : mix(470, 150, easeIn(ramp(t, NAME - 1.5 * BEAT, 1.5 * BEAT)))
    badge(g, -apart, yes, 1 + (yes ? 0.14 * flick : 0), YES, () => {
      g.moveTo(-88, 6)
      g.lineTo(-24, 74)
      g.lineTo(96, -72)
    })
    badge(g, apart, no, 1 + (no ? 0.14 * flick : 0), NO, () => {
      g.moveTo(-74, -74)
      g.lineTo(74, 74)
      g.moveTo(74, -74)
      g.lineTo(-74, 74)
    })
  })
}

function badge(g: G, x: number, on: boolean, scale: number, color: string, mark: () => void) {
  at(g, x, 0, scale * 1.1, 0, () => {
    g.fillStyle = '#0b0420cc'
    g.beginPath()
    g.arc(0, 0, 200, 0, 7)
    g.fill()
    neon(g, color, 18, on ? 1 : 0.06, () => g.arc(0, 0, 200, 0, 7))
    neon(g, color, 34, on ? 1 : 0.06, mark)
  })
}
