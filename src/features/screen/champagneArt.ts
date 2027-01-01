import { BANG, CHAMPAGNE_SECONDS, FIRST_POP, pours, SHAKE_END, SHAKE_FROM, type Pour } from '../../core/champagne'
import type { ScoreEvent, Team } from '../../core/types'
import { POWERUP_KINDS, powerupsOf, WHEEL_FIELDS } from '../../core/wheel'
import { burst, confetti, flash, lasers, palms, synth } from './introStyle'
import { at, back, clamp, easeIn, easeInOut, easeOut, H, hit, mix, ramp, RETRO, rnd, sprite, TAU, W, type G } from './roundIntros/draw'
import { playFx } from './sound'

/** Flasken tegnes med mundingen i 0,0. */
const BOTTLE_H = 640
const PHOTO = 196
/** Her står flaskerne. Navnet er nedenunder. */
const FLOOR = 985
/** Strålens højde for førerholdet, og hvor lidt der altid er. */
const JET_MAX = 135
const JET_MIN = 26

/** Vandret plads til hvert hold, og hvor stor en flaske der kan være på den. */
export function columns(n: number) {
  const width = Math.min(760, 1840 / Math.max(n, 1))
  return { width, size: Math.min(0.94, width / 285), x: (i: number) => W / 2 + (i - (n - 1) / 2) * width }
}
const mouthY = (size: number) => FLOOR - BOTTLE_H * size

export type Champagne = {
  update: (teams: Team[], events: ScoreEvent[]) => void
  paint: (g: G, t: number) => void
}

/** Hele scenen. Uden `show` står stillingen fremme med det samme, uden rystelser og lyd. */
export function createChampagne(show: boolean): Champagne {
  let teams: Team[] = []
  let events: ScoreEvent[] = []
  let now: Pour[] = []
  /** Hvornår og hvordan flaskerne åbnes. Ligger fast, når den første er åbnet, også selv om der gives point imens. */
  let plan = new Map<string, Pick<Pour, 'popAt' | 'pop'>>()
  const levels = new Map<string, number>()
  const played = new Set<string>()
  let last = 0

  const pourOf = (p: Pour): Pour => (show ? { ...p, ...(plan.get(p.team.id) ?? { popAt: 0, pop: 'prop' as const }) } : { ...p, pop: 'prop', popAt: 0.3 })

  function sounds(t: number) {
    if (!show) return
    const cues = [['ryst', 0], ...now.map((p) => pourOf(p)).map((p) => [p.pop, p.popAt] as const)] as [string, number][]
    for (const [name, from] of cues) {
      const key = `${name}${from}`
      if (t < from || played.has(key)) continue
      played.add(key)
      // Genindlæses skærmen undervejs, fortsætter lydene derfra. Er stillingen for længst fremme, er der ingen lyd.
      if (t < CHAMPAGNE_SECONDS) playFx(`champagne-${name}` as 'champagne-ryst', t - from)
    }
  }

  return {
    update(nextTeams, nextEvents) {
      teams = nextTeams
      events = nextEvents
      now = pours(teams, events)
      if (last < FIRST_POP || plan.size === 0) plan = new Map(now.map((p) => [p.team.id, p]))
    },
    paint(g, t) {
      const dt = Math.min(0.1, Math.max(0, t - last))
      last = t
      sounds(t)
      const { size, width, x } = columns(now.length)
      const bangAt = show ? Math.min(BANG, ...now.map((p) => pourOf(p)).filter((p) => p.pop === 'bang').map((p) => p.popAt)) : 0.3

      synth(g, t, t * 0.6)
      palms(g, t * 0.12)
      // Skumklatterne tegnes første gang uden for skærmen, så braget ikke hakker
      if (show && t < 1) for (let k = 0; k < 4; k++) at(g, -400, -400, 1, 0, () => splat(g, k))
      if (t > bangAt) lasers(g, t * 0.6, 0.4)

      // Tæt på, mens der rystes. Kameraet bakker væk, når der bliver stille.
      const near = show ? 1 - easeInOut(ramp(t, SHAKE_END, 0.7)) : 0
      now.map(pourOf).forEach((p, i) => {
        const level = levels.get(p.team.id) ?? p.share
        levels.set(p.team.id, level + (p.share - level) * (1 - Math.exp(-dt * 5)))
        bottle(g, t, p, level, i, x(i), size * mix(1, 1.18, near), width)
      })

      if (show) splash(g, t - bangAt, bangAt - Math.min(...now.map((p) => pourOf(p).popAt)), now.map((_, i) => x(i)))
      if (t < bangAt + 6) {
        confetti(g, t, bangAt, 130)
        for (let i = 0; i < 6; i++) burst(g, 120 + rnd(i + 60) * 1680, 120 + rnd(i + 70) * 330, ramp(t, bangAt + 0.2 + i * 0.3, 1.1), 36, 330, i + 60)
      }
      if (show) flash(g, t, bangAt, 0.25)
    },
  }

  function bottle(g: G, t: number, p: Pour, level: number, i: number, x: number, size: number, width: number) {
    const s = t - p.popAt
    const shaking = show ? ramp(t, SHAKE_FROM, 2.6) * (1 - ramp(t, SHAKE_END - 0.05, 0.1)) : 0
    const beat = t * TAU * 3.2 + i * 2.1
    // Rystes op og ned og fra side til side, vildere og vildere. Lige før proppen går, sitrer flasken.
    const nervous = show ? ramp(t, p.popAt - 0.45, 0.4) * (s < 0 ? 1 : 0) : 0
    const kick = s > 0 ? hit(s, 0, 0.5) * (p.pop === 'pfft' ? 0.15 : 1) : 0
    const angle = shaking * 0.2 * Math.sin(beat) + nervous * 0.025 * Math.sin(t * 75) + 0.012 * Math.sin(t * 1.3 + i * 2) * (s > 0 ? 1 : 0)
    const enter = show ? (1 - back(ramp(t, 0.05 + i * 0.08, 0.5))) * 800 : (1 - easeOut(ramp(t, 0, 0.35))) * 800
    const y = mouthY(size) + enter - shaking * 46 * Math.sin(beat * 2 + 0.7) + kick * 34

    at(g, x, y + (BOTTLE_H / 2) * size, size, angle, () => {
      g.translate(0, -BOTTLE_H / 2)
      // Uden for flasken: strålen kommer op bag foliekanten.
      const jet = s < 0 ? 0 : jetHeight(s, level, p) / size
      if (jet > 0) foam(g, t, jet, p.leads, i)
      // Skummet pibler ud af halsen, mens der rystes.
      if (shaking > 0.4) for (let k = 0; k < 9; k++) drop(g, (k % 2 ? 1 : -1) * mix(20, 90, (t * 1.7 + k / 9) % 1), -6 + 120 * ((t * 1.7 + k / 9) % 1) ** 2, 13)
      at(g, 0, BOTTLE_H / 2, 1, 0, () => glass(g, p.team))
      cork(g, t, s, p, jet, nervous + shaking)
    })

    const name = neonName(g, p.team, width)
    for (const l of name) at(g, x, l.y + Math.max(0, enter), 1, 0, () => neonText(g, l.text, l.px, p.team.color, 'center'))
    if (p.pop === 'pfft' && s > 0 && s < 1.2) puff(g, x, y, s, size)
    if (s > 0) score(g, x, y - jetHeight(s, level, p), s, p, width, size)
  }
}

/** Hvor højt strålen står. En pfft hoster først og kravler så op på sin plads. */
function jetHeight(s: number, level: number, p: Pour) {
  const full = mix(JET_MIN, JET_MAX, level)
  if (p.pop === 'pfft') return full * easeInOut(ramp(s, 0.95, 1.1)) * (1 + 0.05 * Math.sin(s * 9))
  return full * back(ramp(s, 0, p.pop === 'bang' ? 0.55 : 0.4)) * (1 + 0.03 * Math.sin(s * 7))
}

function drop(g: G, x: number, y: number, r: number, alpha = 1) {
  if (alpha <= 0) return
  const before = g.globalAlpha
  g.globalAlpha = before * alpha
  at(g, x, y, r / 40, 0, () =>
    sprite(g, 'skum', 100, 1, (q) => {
      const fill = q.createRadialGradient(-12, -14, 2, 0, 0, 40)
      fill.addColorStop(0, '#fff')
      fill.addColorStop(0.7, '#fff6d6')
      fill.addColorStop(1, '#f3d98f')
      q.fillStyle = fill
      q.beginPath()
      q.arc(0, 0, 40, 0, TAU)
      q.fill()
    }),
  )
  g.globalAlpha = before
}

function foam(g: G, t: number, jet: number, leads: boolean, seed: number) {
  // Dråber, der falder ned omkring strålen
  const n = leads ? 34 : 12
  const power = leads ? 1 : 0.45
  for (let k = 0; k < n; k++) {
    const u = (t * (0.75 + rnd(k) * 0.4) + rnd(k + 40 + seed)) % 1
    const side = (rnd(k + 80) - 0.5) * 2
    drop(g, side * 250 * power * u, -jet - 95 * power * Math.sin(Math.min(1, u * 1.7) * Math.PI) + (jet + 330) * u * u, 7 + rnd(k + 7) * 11, 1 - u ** 3)
  }
  // Selve strålen
  const count = 7 + Math.round(jet / 16)
  for (let k = 0; k < count; k++) {
    const u = (k / count + t * 1.6) % 1
    drop(g, Math.sin(t * 9 + k * 2.4) * (5 + 12 * u), 16 - (jet + 6) * u, mix(20, leads ? 31 : 25, u))
  }
  // Skumhatten under proppen
  for (let k = 0; k < 7; k++) drop(g, (k - 3) * (leads ? 15 : 11), -jet + 5 * Math.sin(t * 8 + k * 1.7) + Math.abs(k - 3) * 6, leads ? 25 : 19)
}

function cork(g: G, t: number, s: number, p: Pour, jet: number, tremble: number) {
  let y = -jet - (s < 0 ? 0 : 14 * ramp(s, 0, 0.3))
  let angle = tremble * 0.1 * Math.sin(t * 60)
  let x = 0
  if (s > 0) {
    if (p.pop === 'pfft') {
      // Et lille trist hop og ned igen
      y -= 62 * Math.sin(ramp(s, 0, 0.6) * Math.PI)
      angle = 0.5 * Math.sin(ramp(s, 0, 0.75) * Math.PI) + 0.1 * Math.sin(t * 4)
    } else {
      // Op ud af skærmen, en tur i luften og ned på toppen af strålen
      const u = ramp(s, 0, p.pop === 'bang' ? 1.25 : 0.8)
      y -= (p.pop === 'bang' ? 1500 : 420) * Math.sin(u * Math.PI)
      x = 90 * Math.sin(u * TAU)
      angle = easeOut(u) * TAU * 3 + 0.14 * Math.sin(t * 5)
    }
  }
  at(g, x, y, 0.72, angle, () => {
    sprite(g, 'prop', [140, 160], 1.5, (q) => {
      q.lineJoin = 'round'
      const wood = q.createLinearGradient(-50, 0, 50, 0)
      wood.addColorStop(0, '#f0c78a')
      wood.addColorStop(0.6, '#d39a55')
      wood.addColorStop(1, '#9c6530')
      q.fillStyle = wood
      q.strokeStyle = '#4a2b10'
      q.lineWidth = 5
      q.beginPath()
      q.moveTo(-27, -14)
      q.lineTo(-33, 24)
      q.lineTo(33, 24)
      q.lineTo(27, -14)
      q.closePath()
      q.fill()
      q.stroke()
      q.beginPath()
      q.roundRect(-46, -58, 92, 48, 20)
      q.fill()
      q.stroke()
      q.fillStyle = '#ffd34d'
      q.beginPath()
      q.ellipse(0, -52, 34, 9, 0, 0, TAU)
      q.fill()
      q.stroke()
      q.fillStyle = '#8a5a2a'
      for (const [cx, cy] of [[-25, -30], [12, -24], [28, -36], [-6, 6], [14, 14]]) q.fillRect(cx, cy, 7, 4)
    })
  })
}

/** Lille grå sky og et endnu mindre "pfft". */
function puff(g: G, x: number, y: number, s: number, size: number) {
  const fade = 1 - ramp(s, 0.9, 0.3)
  for (let k = 0; k < 6; k++) {
    g.globalAlpha = 0.4 * fade
    g.fillStyle = '#e6dff2'
    g.beginPath()
    g.arc(x + (60 + k * 14 * easeOut(ramp(s, 0, 1))) * size, y - (30 + (k % 3) * 16 + s * 30) * size, (12 + k * 4) * size * easeOut(ramp(s, 0, 0.5)), 0, TAU)
    g.fill()
  }
  g.globalAlpha = fade
  g.fillStyle = '#fff'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.font = `italic ${RETRO(Math.max(30, 58 * size))}`
  g.fillText('pfft', x + 170 * size, y - (46 + s * 30) * size)
  g.globalAlpha = 1
}

/** Pointene tæller op over proppen. */
function score(g: G, x: number, y: number, s: number, p: Pour, width: number, size: number) {
  const from = p.pop === 'pfft' ? 1.15 : p.pop === 'bang' ? 1.1 : 0.7
  const grow = back(ramp(s, from, 0.35))
  if (grow <= 0) return
  const value = Math.round(p.score * easeOut(ramp(s, from, 0.9)))
  const px = Math.min(128, width * 0.36)
  if (p.leads) {
    g.font = `${62 * size + 14}px system-ui, "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.fillStyle = '#fff'
    g.globalAlpha = clamp(grow)
    g.fillText('👑', x, y - 50 * size)
    g.globalAlpha = 1
  }
  // Tallet står ved siden af proppen, så det kan være stort uden at ramme skiltet.
  at(g, x + 62 * size + px * 0.18, y - 34 * size, grow, 0, () => neonText(g, String(value), px, p.team.color, 'left'))
}

export function neonText(g: G, text: string, px: number, color: string, align: CanvasTextAlign) {
  g.font = RETRO(px)
  g.textAlign = align
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.strokeStyle = color
  for (const [w, a] of [[0.36, 0.16], [0.24, 0.3], [0.13, 1]]) {
    g.globalAlpha = a
    g.lineWidth = px * w
    g.strokeText(text, 0, 0)
  }
  g.fillStyle = '#fff'
  g.fillText(text, 0, 0)
}

/** Champagnen rammer skærmen fra den første prop (`before` sekunder før braget), står et øjeblik og løber ned, så stillingen kommer til syne. */
function splash(g: G, s: number, before: number, bottles: number[]) {
  if (s <= -before || s > 3.6) return
  for (let i = 0; i < 80; i++) {
    // Før braget holder skummet sig fra flaskehalsene, så man ser propperne gå
    const blocks = rnd(i + 41) * H < 700 && bottles.some((x) => Math.abs(x - ((i * 0.618) % 1) * W) < 300)
    const hitAt = i < 40 && !blocks ? 0.1 - before * rnd(i + 5) : 0.08 + rnd(i + 5) * 0.4
    const grow = back(ramp(s, hitAt, 0.16))
    if (grow <= 0) continue
    const slide = easeIn(ramp(s, 0.65 + rnd(i + 9) * 0.45, 1.6)) * (1000 + 500 * rnd(i + 3))
    const r = 60 + 170 * rnd(i + 21) ** 1.5
    const px = ((i * 0.618) % 1) * W
    const py = rnd(i + 41) * H + slide
    // Sporet efter skummet på ruden
    if (slide > 4) {
      const run = g.createLinearGradient(0, py - Math.min(slide, 500), 0, py)
      run.addColorStop(0, 'rgba(255,246,214,0)')
      run.addColorStop(1, 'rgba(255,246,214,.4)')
      g.globalAlpha = 1 - ramp(s, 1.6, 1.3)
      g.fillStyle = run
      g.fillRect(px - r * 0.5, py - Math.min(slide, 500), r, Math.min(slide, 500))
      g.globalAlpha = 1
    }
    at(g, px, py, (r / 100) * grow, rnd(i + 51) * 0.8 - 0.4, () => splat(g, i % 4))
  }
}

/** En klat skum af mange små bobler. */
const splat = (g: G, kind: number) =>
  sprite(g, `klat${kind}`, 300, 1.2, (q) => {
    const blob = (x: number, y: number, r: number) => {
      const fill = q.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r)
      fill.addColorStop(0, '#fffefa')
      fill.addColorStop(0.75, '#fff5d8')
      fill.addColorStop(1, 'rgba(250,228,170,.75)')
      q.fillStyle = fill
      q.beginPath()
      q.arc(x, y, r, 0, TAU)
      q.fill()
    }
    for (let k = 0; k < 46; k++) {
      const a = k * 2.4 + kind
      const d = 98 * Math.sqrt((46 - k) / 46)
      blob(Math.cos(a) * d * 1.15, Math.sin(a) * d * 0.9, 16 + 24 * rnd(k + kind * 50))
    }
    // Stænk rundt om klatten
    for (let k = 0; k < 9; k++) blob(Math.cos(k * 0.7 + kind) * (125 + 12 * rnd(k)), Math.sin(k * 0.7 + kind) * (112 + 20 * rnd(k + 4)), 4 + 7 * rnd(k + kind + 20))
  })

const photos = new Map<string, HTMLImageElement>()
export function photoOf(url: string) {
  let img = photos.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    photos.set(url, img)
  }
  return img.complete && img.naturalWidth > 0 ? img : null
}
/** Hentes på forhånd, så flaskerne har billeder på fra første øjeblik. */
export const loadPhotos = (teams: Team[]) => teams.forEach((t) => t.photoUrl && photoOf(t.photoUrl))

/** Flasken med holdets billede som etiket: slank hals med guldfolie, lange skrå skuldre og lige krop. Midten er i 0,0. */
function glass(g: G, team: Team) {
  const photo = team.photoUrl ? photoOf(team.photoUrl) : null
  const icons = powerupsOf(team)
  const perks = POWERUP_KINDS.map((k) => WHEEL_FIELDS[k].icon.repeat(icons[k])).join('')
  const key = ['flaske', team.id, team.name, team.color, team.photoUrl?.length, team.photoUrl?.slice(-24), !!photo, perks, document.fonts.check(RETRO(40))].join('|')
  sprite(g, key, [360, BOTTLE_H + 120], 2, (q) => {
    q.translate(0, -BOTTLE_H / 2)
    q.lineJoin = 'round'
    const outline = () => {
      q.beginPath()
      q.moveTo(-27, 0)
      q.lineTo(-27, 12)
      q.quadraticCurveTo(-36, 16, -34, 30)
      q.lineTo(-29, 40)
      q.lineTo(-34, 130)
      q.bezierCurveTo(-42, 232, -118, 226, -118, 350)
      q.lineTo(-118, BOTTLE_H - 22)
      q.quadraticCurveTo(-117, BOTTLE_H, -94, BOTTLE_H)
      q.quadraticCurveTo(0, BOTTLE_H + 6, 94, BOTTLE_H)
      q.quadraticCurveTo(117, BOTTLE_H, 118, BOTTLE_H - 22)
      q.lineTo(118, 350)
      q.bezierCurveTo(118, 226, 42, 232, 34, 130)
      q.lineTo(29, 40)
      q.lineTo(34, 30)
      q.quadraticCurveTo(36, 16, 27, 12)
      q.lineTo(27, 0)
      q.closePath()
    }
    outline()
    const green = q.createLinearGradient(-118, 0, 118, 0)
    for (const [stop, color] of [[0, '#03130c'], [0.14, '#2f9a5f'], [0.3, '#0f5535'], [0.7, '#08301f'], [0.92, '#1a6a43'], [1, '#02100a']] as const) green.addColorStop(stop, color)
    q.shadowColor = team.color
    q.shadowBlur = 45
    q.fillStyle = green
    q.fill()
    q.strokeStyle = team.color
    q.lineWidth = 6
    q.stroke()
    q.shadowBlur = 0
    q.textAlign = 'center'
    q.textBaseline = 'middle'

    q.save()
    outline()
    q.clip()
    // Den tykke bund
    const base = q.createLinearGradient(0, BOTTLE_H - 40, 0, BOTTLE_H)
    base.addColorStop(0, 'rgba(0,0,0,0)')
    base.addColorStop(1, 'rgba(0,0,0,.6)')
    q.fillStyle = base
    q.fillRect(-120, BOTTLE_H - 40, 240, 50)
    // Guldfolien ned over halsen, med spids kant som på en rigtig flaske
    const foil = () => {
      q.beginPath()
      q.moveTo(-130, -5)
      q.lineTo(130, -5)
      q.lineTo(130, 176)
      q.lineTo(64, 190)
      q.lineTo(0, 232)
      q.lineTo(-64, 190)
      q.lineTo(-130, 176)
      q.closePath()
    }
    const gold = q.createLinearGradient(-52, 0, 52, 0)
    for (const [stop, color] of [[0, '#8a5a10'], [0.28, '#fff3b8'], [0.45, '#f0c040'], [0.75, '#c78d1e'], [1, '#7a4a08']] as const) gold.addColorStop(stop, color)
    foil()
    q.fillStyle = gold
    q.fill()
    q.strokeStyle = '#7a4a08'
    q.lineWidth = 4
    q.stroke()
    // Folderne i folien
    q.save()
    foil()
    q.clip()
    q.lineWidth = 2
    for (let k = 0; k < 16; k++) {
      const y = 44 + k * 11
      q.strokeStyle = k % 2 ? 'rgba(122,74,8,.4)' : 'rgba(255,250,214,.5)'
      q.beginPath()
      q.moveTo(-60 + 50 * rnd(k), y)
      q.lineTo(-20 + 60 * rnd(k + 9), y + 9 * (rnd(k + 20) - 0.5))
      q.stroke()
    }
    q.restore()
    q.fillStyle = 'rgba(122,74,8,.7)'
    q.fillRect(-60, 38, 120, 5)
    // Båndet om halsen
    q.fillStyle = team.color
    q.fillRect(-60, 122, 120, 26)
    q.fillStyle = '#1a0b2e'
    q.font = RETRO(17)
    q.fillText('2026', 0, 136)
    q.restore()

    // Etiketten
    q.fillStyle = '#fff8e3'
    q.strokeStyle = '#d9a52e'
    q.lineWidth = 5
    q.beginPath()
    q.roundRect(-109, 344, 218, 252, 10)
    q.fill()
    q.stroke()
    q.save()
    q.beginPath()
    q.roundRect(-PHOTO / 2, 354, PHOTO, PHOTO, 6)
    q.clip()
    q.fillStyle = team.color
    q.fillRect(-PHOTO / 2, 354, PHOTO, PHOTO)
    if (photo) {
      // Udfylder firkanten uden at strække billedet
      const k = Math.min(photo.naturalWidth, photo.naturalHeight)
      q.drawImage(photo, (photo.naturalWidth - k) / 2, (photo.naturalHeight - k) / 2, k, k, -PHOTO / 2, 354, PHOTO, PHOTO)
    }
    q.restore()
    q.fillStyle = '#1a0b2e'
    if (!photo) {
      q.font = RETRO(110)
      q.fillText(team.name.trim().charAt(0).toUpperCase() || '?', 0, 354 + PHOTO / 2)
    }
    q.font = perks ? '30px system-ui, "Segoe UI Emoji", "Noto Color Emoji", sans-serif' : RETRO(24)
    q.fillStyle = '#a8761a'
    q.fillText(perks || 'BRUT', 0, 575, 200)
    // Lyset i glasset
    q.strokeStyle = 'rgba(255,255,255,.5)'
    q.lineCap = 'round'
    q.lineWidth = 7
    q.beginPath()
    q.moveTo(-99, 326)
    q.quadraticCurveTo(-94, 268, -68, 232)
    q.stroke()
  })
}

const names = new Map<string, { text: string; px: number; y: number }[]>()
/** Navnet under flasken på én linje, hvis det kan læses, ellers på to. */
export function neonName(g: G, { name }: Team, width: number) {
  const key = [name, width, document.fonts.check(RETRO(40))].join('|')
  let lines = names.get(key)
  if (!lines) {
    g.font = RETRO(100)
    const fit = (text: string, max: number) => Math.min(max, ((width - 26) * 100) / Math.max(1, g.measureText(text).width))
    const one = fit(name, 52)
    const words = name.trim().split(/\s+/)
    if (one >= 26 || words.length < 2) lines = [{ text: name, px: one, y: 1034 }]
    else {
      const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
      const best = splits.map((two) => ({ two, px: Math.min(...two.map((l) => fit(l, 30))) })).sort((a, b) => b.px - a.px)[0]
      lines = best.two.map((text, i) => ({ text, px: best.px, y: 1019 + i * 34 }))
    }
    names.set(key, lines)
  }
  return lines
}
