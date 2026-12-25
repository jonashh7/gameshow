import track from '../../core/newsMouth.json'

/** [tid i lyden, mundstilling, styrke 0-1], skrevet af scripts/make-news.py. */
type Key = [number, string, number]
const KEYS = track as Key[]

/** Halv bredde og åbning for hver mundstilling. */
const SHAPES: Record<string, { width: number; open: number }> = {
  '-': { width: 40, open: 0 },
  M: { width: 34, open: 0 },
  F: { width: 36, open: 8 },
  S: { width: 42, open: 11 },
  L: { width: 37, open: 17 },
  A: { width: 42, open: 46 },
  E: { width: 49, open: 28 },
  O: { width: 24, open: 36 },
}

/** Mundens bevægelse breder sig lidt til begge sider, som når man taler. Lukkede læber vejer tungest, så de når at mødes. */
const REACH = 0.045
const LIPS_WEIGHT = 10

/** Munden til tiden `t`. Uden stemme, og når der ikke tales, er den lukket i et lille smil. */
export function mouthAt(t: number) {
  let sum = 0
  let width = 0
  let open = 0
  let rest = 0
  let loud = 0
  for (let i = 0; i < KEYS.length; i++) {
    const [at, shape, size] = KEYS[i]
    if (at > t + REACH) break
    const end = KEYS[i + 1]?.[0] ?? Infinity
    if (end < t - REACH) continue
    const w = (Math.min(end, t + REACH) - Math.max(at, t - REACH)) * (shape === 'M' ? LIPS_WEIGHT : 1)
    const target = SHAPES[shape] ?? SHAPES['-']
    sum += w
    width += w * target.width
    open += w * target.open * (0.45 + 0.55 * size)
    if (shape === '-') rest += w
    else loud += w * size
  }
  if (sum <= 0) return { ...SHAPES['-'], smile: 7, loud: 0 }
  return { width: width / sum, open: open / sum, smile: 2 + (5 * rest) / sum, loud: loud / sum }
}
