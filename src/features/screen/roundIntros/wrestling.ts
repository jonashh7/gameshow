import { at, CYAN, type G, H, mix, neon, PINK, rnd, sprite, TAU, W, YELLOW } from './draw'
import { INK, limb, shape, star } from './toon'

/** Figurerne i Body Slam-udgaven: wrestlere med masker, ringen og mesterbæltet. Alle er opdigtede. */

export interface Fighter {
  id: string
  mask: string
  trim: string
  skin: string
  trunks: string
}
export const ROSA: Fighter = { id: 'rosa', mask: '#ff3fa8', trim: YELLOW, skin: '#f2a679', trunks: '#7a1fd1' }
export const TURKIS: Fighter = { id: 'turkis', mask: '#16c7d8', trim: '#ffffff', skin: '#c98560', trunks: '#ff7a1a' }

export type Pose = 'klar' | 'loeft' | 'stiv' | 'jubel'

/** Arme som skulder, albue og hånd. Den bageste først. */
const ARMS: Record<Pose, [number[], number[]]> = {
  klar: [[66, -396, 150, -400, 190, -470], [-62, -392, 20, -300, 128, -356]],
  loeft: [[62, -400, 124, -480, 96, -600], [-62, -400, -128, -480, -96, -600]],
  stiv: [[66, -392, 150, -440, 190, -540], [-66, -392, -150, -440, -186, -540]],
  jubel: [[64, -400, 168, -430, 176, -560], [-64, -400, -168, -430, -176, -560]],
}
const LEGS: Record<Pose, [number[], number[]]> = {
  klar: [[44, -214, 118, -140, 104, -44], [-44, -214, -112, -130, -116, -44]],
  loeft: [[42, -214, 92, -130, 78, -44], [-42, -214, -92, -130, -86, -44]],
  stiv: [[36, -214, 78, -130, 44, -44], [-36, -214, -66, -130, -50, -44]],
  jubel: [[44, -214, 96, -130, 100, -44], [-44, -214, -96, -130, -108, -44]],
}

/** Wrestler med fødderne i 0,0. Han kigger mod højre. */
export function fighter(g: G, f: Fighter, pose: Pose) {
  sprite(g, `wrestler${f.id}${pose}`, [640, 1480], 1.3, (own) => paintFighter(own, f, pose))
}

function paintFighter(g: G, f: Fighter, pose: Pose) {
  const [farArm, nearArm] = ARMS[pose]
  arm(g, f, farArm)
  LEGS[pose].forEach((leg) => {
    limb(g, f.skin, 74, leg)
    const [x] = [leg[4]]
    // Støvle med snørebånd
    shape(g, f.mask, () => {
      g.moveTo(x - 44, -104)
      g.lineTo(x + 40, -104)
      g.lineTo(x + 42, -40)
      g.quadraticCurveTo(x + 88, -34, x + 92, 0)
      g.lineTo(x - 46, 0)
    })
    g.strokeStyle = f.trim
    g.lineWidth = 7
    g.beginPath()
    for (const y of [-84, -64, -44]) {
      g.moveTo(x - 4, y)
      g.lineTo(x + 32, y + 6)
    }
    g.stroke()
  })
  // Bred overkrop, der smalner ind mod hofterne
  shape(g, f.skin, () => {
    g.moveTo(-92, -436)
    g.quadraticCurveTo(0, -462, 94, -436)
    g.quadraticCurveTo(122, -360, 72, -236)
    g.lineTo(-72, -236)
    g.quadraticCurveTo(-122, -360, -92, -436)
  })
  g.strokeStyle = `${INK}aa`
  g.lineWidth = 7
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(-58, -352)
  g.quadraticCurveTo(-22, -328, 8, -350)
  g.quadraticCurveTo(44, -328, 76, -354)
  g.moveTo(10, -322)
  g.lineTo(8, -268)
  g.stroke()
  // Trusser med stjerne
  shape(g, f.trunks, () => {
    g.moveTo(-78, -262)
    g.lineTo(78, -262)
    g.lineTo(86, -196)
    g.lineTo(20, -166)
    g.lineTo(-20, -166)
    g.lineTo(-86, -196)
  })
  shape(g, f.trim, () => g.rect(-80, -272, 160, 26), 7)
  star(g, 4, -214, 30, f.trim)
  limb(g, f.skin, 60, [0, -448, 4, -470])
  at(g, 8, -520, 1, 0, () => paintMask(g, f))
  arm(g, f, nearArm)
}

function arm(g: G, f: Fighter, a: number[]) {
  limb(g, f.skin, 60, a)
  const [ex, ey, hx, hy] = a.slice(2)
  // Håndledsbånd og knytnæve
  limb(g, f.trim, 54, [mix(ex, hx, 0.66), mix(ey, hy, 0.66), mix(ex, hx, 0.76), mix(ey, hy, 0.76)], 7)
  shape(g, f.skin, () => g.arc(hx, hy, 38, 0, TAU))
  g.strokeStyle = INK
  g.lineWidth = 5
  g.beginPath()
  for (const d of [-12, 2, 16]) {
    g.moveTo(hx + d, hy - 30)
    g.lineTo(hx + d, hy - 12)
  }
  g.stroke()
}

/** Masken med midten i 0,0, ca. 150 bred og 180 høj. Den kigger lidt mod højre. */
export function paintMask(g: G, { mask, trim, skin }: Pick<Fighter, 'mask' | 'trim' | 'skin'>) {
  const head = () => {
    g.moveTo(-70, -20)
    g.bezierCurveTo(-76, -112, 82, -112, 78, -18)
    g.quadraticCurveTo(80, 52, 40, 78)
    g.quadraticCurveTo(4, 94, -34, 74)
    g.quadraticCurveTo(-70, 46, -70, -20)
  }
  // Snøren i nakken
  limb(g, trim, 10, [-62, 20, -104, 44, -112, 78], 6)
  limb(g, trim, 10, [-64, 6, -116, 14, -136, 42], 6)
  shape(g, mask, head)
  g.save()
  g.beginPath()
  head()
  g.clip()
  // Flammer op over panden
  g.fillStyle = trim
  g.beginPath()
  g.moveTo(-90, -14)
  g.quadraticCurveTo(-40, -44, -46, -84)
  g.quadraticCurveTo(-14, -60, -6, -30)
  g.quadraticCurveTo(6, -74, 10, -104)
  g.quadraticCurveTo(28, -66, 30, -30)
  g.quadraticCurveTo(44, -54, 68, -78)
  g.quadraticCurveTo(64, -40, 90, -14)
  g.quadraticCurveTo(40, -34, 12, 2)
  g.quadraticCurveTo(-26, -34, -90, -14)
  g.fill()
  g.restore()
  for (const s of [-1, 1]) shape(g, '#ffffff', () => {
    g.moveTo(12 + s * 12, 4)
    g.quadraticCurveTo(12 + s * 26, -24, 12 + s * 56, -22)
    g.quadraticCurveTo(12 + s * 54, 12, 12 + s * 22, 14)
  }, 7)
  g.fillStyle = INK
  for (const x of [-16, 46]) {
    g.beginPath()
    g.arc(x, -3, 8, 0, TAU)
    g.fill()
  }
  shape(g, skin, () => g.ellipse(14, 48, 32, 18, 0, 0, TAU), 7)
  g.strokeStyle = INK
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(-8, 50)
  g.quadraticCurveTo(14, 42, 36, 50)
  g.stroke()
}

/** Hallen: publikum i mørket, lyskastere og ringen med tre reb. */
export const MAT = 905
export function arena(g: G) {
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'wrestlinghal', [W + 120, H + 120], 1, paintArena))
}

function paintArena(g: G) {
  g.translate(-W / 2, -H / 2)
  const dark = g.createLinearGradient(0, 0, 0, H)
  dark.addColorStop(0, '#0b0420')
  dark.addColorStop(0.6, '#3b0f63')
  dark.addColorStop(1, '#12051f')
  g.fillStyle = dark
  g.fillRect(-60, -60, W + 120, H + 120)
  // Publikum i fire rækker, de bageste mindst
  for (let row = 0; row < 4; row++) {
    g.fillStyle = ['#2c0d4e', '#240a42', '#1b0735', '#130427'][row]
    const r = 20 + row * 8
    for (let i = 0; i < 62 - row * 9; i++) {
      const x = -60 + i * (r * 2 - 4) + rnd(i + row * 70) * 16
      const y = 410 + row * 74 + rnd(i * 3 + row) * 22
      g.beginPath()
      g.arc(x, y, r, 0, TAU)
      g.fill()
      g.beginPath()
      g.ellipse(x, y + r * 2.1, r * 1.5, r * 1.4, 0, 0, TAU)
      g.fill()
      if (rnd(i * 7 + row) > 0.72) {
        g.fillRect(x + r, y - r * 2, r * 0.6, r * 3)
      }
    }
  }
  // Lysrig
  g.fillStyle = '#05020c'
  g.fillRect(-60, 30, W + 120, 26)
  for (let i = 0; i < 9; i++) {
    const x = 120 + i * 210
    g.fillRect(x - 22, 50, 44, 40)
    g.fillStyle = [PINK, CYAN, YELLOW][i % 3]
    g.beginPath()
    g.ellipse(x, 92, 26, 11, 0, 0, TAU)
    g.fill()
    g.fillStyle = '#05020c'
  }
  // Måtten
  shape(g, '#efe3ff', () => {
    g.moveTo(300, 770)
    g.lineTo(W - 300, 770)
    g.lineTo(W + 40, 985)
    g.lineTo(-40, 985)
  }, 12)
  at(g, W / 2, 880, [2.6, 0.7], 0, () => star(g, 0, 0, 150, '#d3b8f5'))
  shape(g, '#1b0735', () => g.rect(-80, 985, W + 160, 160), 12)
  neon(g, PINK, 8, 0.9, () => {
    g.moveTo(-60, 1020)
    g.lineTo(W + 60, 1020)
  })
  // Hjørnestolper og reb
  ;[PINK, '#ffffff', CYAN].forEach((color, i) => {
    const y = 560 + i * 68
    neon(g, color, 9, 0.85, () => {
      g.moveTo(-60, y - 70 + i * 22)
      g.lineTo(300, y)
      g.lineTo(W - 300, y)
      g.lineTo(W + 60, y - 70 + i * 22)
    })
  })
  for (const x of [300, W - 300]) {
    shape(g, '#3a1a66', () => g.rect(x - 16, 520, 32, 256), 9)
    for (let i = 0; i < 3; i++) shape(g, i % 2 ? '#ffffff' : YELLOW, () => g.roundRect(x - 27, 540 + i * 68, 54, 42, 10), 7)
  }
}

/** Mesterbæltet med midten i 0,0: 900 bredt og 380 højt. */
export function belt(g: G) {
  sprite(g, 'mesterbælte', [960, 420], 1.5, paintBelt)
}

export function paintBelt(g: G) {
  const gold = g.createLinearGradient(0, -180, 0, 180)
  for (const [k, c] of [[0, '#fff6b8'], [0.35, '#ffd21f'], [0.55, '#e69a00'], [0.75, '#ffdb4a'], [1, '#b36b00']] as const) gold.addColorStop(k, c)
  // Læderremmen buer ned i enderne
  shape(g, '#2b1145', () => {
    g.moveTo(-440, -62)
    g.quadraticCurveTo(0, -140, 440, -62)
    g.lineTo(452, 82)
    g.quadraticCurveTo(0, 20, -452, 82)
  }, 13)
  g.strokeStyle = PINK
  g.lineWidth = 5
  g.setLineDash([18, 12])
  g.beginPath()
  g.moveTo(-424, -42)
  g.quadraticCurveTo(0, -118, 424, -42)
  g.moveTo(-432, 62)
  g.quadraticCurveTo(0, 0, 432, 62)
  g.stroke()
  g.setLineDash([])
  const plate = (x: number, y: number, w: number, h: number, turn: number) => at(g, x, y, 1, turn, () => {
    shape(g, '#ffd21f', () => g.roundRect(-w / 2, -h / 2, w, h, 20), 11)
    g.fillStyle = gold
    g.fill()
    shape(g, '#c77f00', () => g.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 12), 5)
    star(g, 0, 0, h * 0.34, '#fff6b8')
  })
  plate(-345, -2, 104, 122, -0.13)
  plate(345, -2, 104, 122, 0.13)
  plate(-226, -26, 104, 148, -0.07)
  plate(226, -26, 104, 148, 0.07)
  // Midterpladen med takker, juveler og krone
  shape(g, '#ffd21f', () => {
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU - Math.PI / 2
      const r = i % 2 ? 1 : 1.1
      g.lineTo(Math.cos(a) * 168 * r, Math.sin(a) * 164 * r)
    }
  }, 13)
  g.fillStyle = gold
  g.fill()
  shape(g, '#8b1fd6', () => g.ellipse(0, 0, 124, 120, 0, 0, TAU), 9)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    shape(g, i % 2 ? CYAN : PINK, () => g.arc(Math.cos(a) * 144, Math.sin(a) * 141, 10, 0, TAU), 4)
  }
  at(g, 0, 20, 1, 0, () => shape(g, '#ffe14d', () => {
    g.moveTo(-76, 44)
    g.lineTo(-90, -54)
    g.lineTo(-42, -14)
    g.lineTo(0, -82)
    g.lineTo(42, -14)
    g.lineTo(90, -54)
    g.lineTo(76, 44)
  }, 9))
  for (const [x, y] of [[-90, -38], [0, -66], [90, -38]]) shape(g, '#ffffff', () => g.arc(x, y, 12, 0, TAU), 6)
  // Genskin
  g.strokeStyle = '#ffffffcc'
  g.lineWidth = 12
  g.lineCap = 'round'
  g.beginPath()
  g.arc(0, 0, 146, -2.7, -2)
  g.stroke()
}
