/** Fra lydens frekvenser til højden på neonbjælkerne. Bas til venstre, diskant til højre. */

const LOW_HZ = 45
const HIGH_HZ = 12000
/** Hver bjælke måles mellem sit eget svageste og stærkeste niveau for nylig. Ellers står den bare højt i kraftige sange. */
const ADAPT = 0.006
/** Så stort et udsving regnes altid med, så næsten ens lyd ikke får bjælkerne til at flakse. */
const MIN_RANGE = 0.22
/** Under det her er der stille, og det tæller ikke med som bjælkens svageste niveau. */
const SILENCE = 0.05
/** Over 1 gør forskel på slag og pause tydeligere. */
const PUNCH = 1.4
const FALL = 0.86

/** Hvilke frekvensbånd hører til hver bjælke? Fordelt efter tonehøjde, og hver får mindst ét bånd for sig selv. */
export function barEdges(bars: number, bins: number, sampleRate: number): number[] {
  const hz = sampleRate / 2 / bins
  const edges = [Math.max(1, Math.round(LOW_HZ / hz))]
  for (let i = 1; i <= bars; i++) {
    const at = Math.round((LOW_HZ * (HIGH_HZ / LOW_HZ) ** (i / bars)) / hz)
    edges.push(Math.min(bins, Math.max(edges[i - 1] + 1, at)))
  }
  return edges
}

export function createBars(bars: number, bins: number, sampleRate: number) {
  const edges = barEdges(bars, bins, sampleRate)
  const high = new Array<number>(bars).fill(0)
  const low = new Array<number>(bars).fill(1)
  const heights = new Array<number>(bars).fill(0)
  /** `data` er 0-255 pr. bånd. Giver 0-1 pr. bjælke. */
  return (data: Uint8Array): number[] => {
    for (let i = 0; i < bars; i++) {
      let sum = 0
      for (let b = edges[i]; b < edges[i + 1]; b++) sum += data[b]
      const level = sum / (edges[i + 1] - edges[i]) / 255
      let h = 0
      if (level > SILENCE) {
        high[i] = Math.max(level, high[i] - (high[i] - level) * ADAPT)
        low[i] = Math.min(level, low[i] + (level - low[i]) * ADAPT)
        const range = Math.max(MIN_RANGE, high[i] - low[i])
        h = Math.max(0, 1 - (high[i] - level) / range) ** PUNCH
      }
      // Op med det samme, blødt ned igen.
      heights[i] = Math.max(h, heights[i] * FALL)
    }
    return heights
  }
}
