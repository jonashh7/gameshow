import { at, back, clamp, CYAN, easeIn, easeInOut, easeOut, type G, H, hit, mix, PINK, ramp, RETRO, rnd, sprite, TAU, W, YELLOW } from './draw'
import { widthOf } from './stage'
import { INK, shape } from './toon'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
/** Et bogstav lander på hver af de tydelige stavelser i "Har du ordet i din magt? Nu er det tid til" */
const LAND = [0.6, 0.86, 1.28, 1.68, 2.7, 3.05, 3.38, 3.82]
/** Slaget før pausen. Her er tiden gået. */
const EMPTY = 4.28
const KORT = 5.06
const SAGT = 5.73
const DROP = 6.19

/** Bogstavernes størrelse i navnet */
const SIZE = 250
/** Bogstavernes pladser i glasset, fra den, der falder først. 0,0 er glassets hals. */
const ABOVE = [[0, -78], [-54, -138], [54, -138], [-92, -204], [0, -206], [92, -204], [-48, -268], [50, -268]]
const BELOW = [[-104, 246], [38, 250], [-34, 248], [108, 246], [-66, 182], [72, 184], [4, 180], [2, 116]]
/** Rækkefølgen er blandet, så navnet ikke kan læses i glasset. */
const ORDER = [3, 6, 0, 5, 2, 7, 1, 4]

/** Kort sagt: bogstaver drysser gennem et timeglas. Når tiden er gået, bliver de til rundens navn, og glasset vendes. */
export function drawKortSagt(g: G, t: number, title: string) {
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'aften', [W, H], 1, paintEvening))
  const up = easeInOut(ramp(t, KORT - 0.1, 0.5))
  const tick = Math.max(...LAND.map((at) => hit(t, at, 0.2)))
  const x = W / 2
  const y = mix(550, 282, up)
  const scale = mix(1.32, 0.62, up) * (1 + 0.006 * tick)
  at(g, x, y, scale, 0, () => glass(g, t))
  letters(g, t, title, x, y, scale)
  if (t < 0.35) {
    g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, t) / 0.35})`
    g.fillRect(0, 0, W, H)
  }
}

/** Glasset med sandet. Efter navnet vendes det, og tiden går i gang igen. */
function glass(g: G, t: number) {
  const turn = easeInOut(ramp(t, DROP, 0.7))
  const again = turn > 0.5 // halvvejs rundt er sandet øverst igen
  at(g, 0, 0, 1, (turn - (again ? 1 : 0)) * Math.PI, () => {
    g.fillStyle = '#ffffff2e'
    g.beginPath()
    outline(g)
    g.fill()
    g.save()
    g.beginPath()
    outline(g)
    g.clip()
    // Hvor meget sand der er løbet igennem, 0-1
    const run = again ? ramp(t, DROP + 0.7, 30) : ramp(t, 0.15, EMPTY - 0.15)
    sand(g, run, run > 0 && run < 1 ? t : null)
    g.restore()
    sprite(g, 'timeglas', [520, 760], 1.5, paintFrame)
  })
}

/** Glassets form: to klokker med en smal hals. */
function outline(g: G) {
  g.moveTo(-176, -306)
  g.bezierCurveTo(-176, -130, -34, -70, -30, 0)
  g.bezierCurveTo(-34, 70, -176, 130, -176, 306)
  g.lineTo(176, 306)
  g.bezierCurveTo(176, 130, 34, 70, 30, 0)
  g.bezierCurveTo(34, -70, 176, -130, 176, -306)
  g.closePath()
}

function sand(g: G, run: number, flowing: number | null) {
  g.fillStyle = '#ff9d4d'
  if (run < 1) {
    const top = mix(-196, 6, run ** 1.5)
    g.beginPath()
    g.moveTo(-190, top)
    g.quadraticCurveTo(0, top + 44 * Math.min(1, run * 6), 190, top)
    g.lineTo(190, 0)
    g.lineTo(-190, 0)
    g.fill()
  }
  const heap = mix(306, 214, run ** 0.7)
  g.beginPath()
  g.moveTo(-190, 306)
  g.lineTo(-190, heap + 34)
  g.quadraticCurveTo(0, heap - 40, 190, heap + 34)
  g.lineTo(190, 306)
  g.fill()
  if (flowing === null) return
  g.fillRect(-4, -10, 8, heap)
  for (let i = 0; i < 14; i++) {
    const k = (flowing * 1.6 + rnd(i)) % 1
    g.fillRect((rnd(i + 20) - 0.5) * 26 - 3, k * heap, 6, 6)
  }
}

function paintFrame(g: G) {
  g.lineJoin = 'round'
  g.strokeStyle = INK
  g.lineWidth = 22
  g.beginPath()
  outline(g)
  g.stroke()
  g.strokeStyle = '#ffffff'
  g.lineWidth = 8
  g.stroke()
  // Genskin i glasset
  g.lineCap = 'round'
  g.strokeStyle = '#ffffffaa'
  g.lineWidth = 12
  g.beginPath()
  g.moveTo(-146, -262)
  g.quadraticCurveTo(-140, -190, -108, -140)
  g.moveTo(-146, 262)
  g.quadraticCurveTo(-142, 214, -124, 176)
  g.stroke()
  for (const s of [-1, 1]) {
    shape(g, PINK, () => g.roundRect(-226, s * 330 - 30, 452, 60, 24), 12)
    g.fillStyle = '#ffffff66'
    g.fillRect(-196, s * 330 - 16, 392, 9)
  }
}

/** Bogstaverne falder ned gennem halsen ét for ét og flyver til sidst ud på deres plads i navnet. */
function letters(g: G, t: number, title: string, gx: number, gy: number, scale: number) {
  if (!document.fonts.check(RETRO(100))) return
  const words = title.toUpperCase().split(' ')
  const full = widthOf(g, title.toUpperCase())
  const size = Math.min(SIZE, 1600 / full)
  let left = -full / 2
  let i = 0
  words.forEach((word, w) => {
    for (const letter of word) {
      const width = widthOf(g, letter)
      const home = W / 2 + (left + width / 2) * size
      left += width
      const n = i % ORDER.length
      const place = ORDER[n]
      const color = w ? CYAN : YELLOW
      const [x, y, turn, squeeze] = inGlass(t, place, n)
      const from = (w ? SAGT : KORT) - 0.05 + 0.035 * (i - (w ? words[0].length : 0))
      const k = easeOut(ramp(t, from, 0.34))
      const small = 0.27 * scale
      const settle = 1 + 0.05 * hit(t, DROP, 0.35)
      const big = (size / SIZE) * settle
      const s = mix(small, big, k)
      at(g, mix(gx + x * scale, home, k), mix(gy + y * scale, 775, k) - 90 * Math.sin(Math.PI * k), [s * mix(squeeze, 1, k), s], turn * (1 - k), () =>
        sprite(g, `bogstav${letter}${color}`, [SIZE * 1.5, SIZE * 1.6], 1, (own) => paintLetter(own, letter, color)),
      )
      i++
    }
    left += widthOf(g, `${word} `) - widthOf(g, word)
  })
}

/** Bogstavets plads i glasset: x, y, drejning og hvor smalt det er, når det klemmes gennem halsen. */
function inGlass(t: number, place: number, n: number): [number, number, number, number] {
  const tilt = (rnd(n + 3) - 0.5) * 1.3
  const start = LAND[place] - 0.34
  if (t < start) {
    const [x, y] = above(t, place)
    return [x, y, tilt, 1]
  }
  const [x, y] = BELOW[place]
  const sink = ramp(t, start, 0.12)
  const fall = easeIn(ramp(t, start + 0.12, 0.22))
  const hop = 10 * Math.sin(Math.PI * clamp((t - LAND[place]) / 0.16))
  if (sink < 1) {
    const [fromX, fromY] = above(start, place)
    return [mix(fromX, 0, sink), mix(fromY, 0, sink), mix(tilt, 0, sink), mix(1, 0.7, sink)]
  }
  return [x * fall, y * fall - hop, -tilt * fall, mix(0.7, 1, back(fall))]
}

/** Bunken synker sammen mod halsen, hver gang et bogstav falder. */
function above(t: number, place: number) {
  const [x, y] = ABOVE[place]
  const low = y + 22 * LAND.slice(0, place).reduce((sum, land) => sum + easeInOut(ramp(t, land - 0.3, 0.3)), 0)
  return [x * Math.sqrt(low / y), low]
}

function paintLetter(g: G, letter: string, color: string) {
  g.font = RETRO(SIZE)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.strokeStyle = INK
  g.lineWidth = SIZE * 0.17
  for (let d = 0; d <= 12; d += 4) g.strokeText(letter, 0, d)
  g.fillStyle = color
  g.fillText(letter, 0, 0)
}

/** Rolig aftenhimmel med en stor, lys skive bag timeglasset. */
function paintEvening(g: G) {
  g.translate(-W / 2, -H / 2)
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#2b0d5e')
  sky.addColorStop(0.55, '#8a2a9e')
  sky.addColorStop(1, '#ff5f9e')
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  const disc = g.createLinearGradient(0, 120, 0, 980)
  disc.addColorStop(0, '#b04fd0')
  disc.addColorStop(1, '#ff8fb0')
  g.fillStyle = disc
  g.beginPath()
  g.arc(W / 2, 550, 440, 0, TAU)
  g.fill()
}
