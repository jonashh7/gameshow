import { BANG, CHAMPAGNE_SECONDS, FIRST_POP, pours, type Pour } from '../../core/champagne'
import { champion } from '../../core/lead'
import type { ScoreEvent, Team } from '../../core/types'
import { columns, neonName, neonText, photoOf, type Champagne } from './champagneArt'
import { burst, confetti, flash } from './introStyle'
import { at, back, clamp, easeIn, easeInOut, easeOut, H, hit, mix, pulse, ramp, RETRO, rnd, sprite, TAU, W, YELLOW, type G } from './roundIntros/draw'
import { limb, shape, star } from './roundIntros/toon'
import { arena, belt, fighter, MAT, paintMask, type Fighter } from './roundIntros/wrestling'
import { playFx } from './sound'

/**
 * Stillingen i Body Slam-udgaven: holdene ryger sammen i en støvsky, taberne bliver kastet ud, sidstepladsen først,
 * og førerholdet springer frem og løfter mesterbæltet. Skamlernes højde følger pointene. Tiderne er champagnens (core/champagne.ts),
 * og lydene laves af scripts/make-wrestling-sounds.py.
 */

/** Her går de i kødet på hinanden. Lydens slag begynder her. */
const CLASH = 1.25
const CLOUD_X = W / 2
const CLOUD_Y = 610
const FLOOR = 972
const LOW = 132
const HIGH = 265
/** Så længe er man om at flyve ud af skyen. */
const FLIGHT = 0.5

const SKIN = ['#f2a679', '#c98560', '#e0a07c', '#a8693f', '#f4b894']
/** Gul er ikke til at se på et gult hold. */
const trimOf = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  return r > 190 && g > 160 && b < 140 ? '#ff2bd6' : YELLOW
}
const fighterOf = (team: Team, i: number): Fighter => ({ id: team.color, mask: team.color, trim: trimOf(team.color), skin: SKIN[i % SKIN.length], trunks: '#3a1a66' })

export function createRing(show: boolean): Champagne {
  let now: Pour[] = []
  let holder: string | null = null
  /** Rækkefølgen ligger fast, når den første er kastet ud, også selv om der gives point imens. */
  let plan = new Map<string, number>()
  const levels = new Map<string, number>()
  const played = new Set<string>()
  let last = 0
  const outAt = (p: Pour) => (show ? (plan.get(p.team.id) ?? 0) : 0)

  function sounds(t: number) {
    if (!show) return
    const cues: [name: 'ring-kamp' | 'ring-slam' | 'ring-fald', at: number][] = [['ring-kamp', 0], ...now.map((p) => (outAt(p) >= Math.min(BANG, lastOut()) ? (['ring-slam', outAt(p)] as [name: 'ring-slam', at: number]) : (['ring-fald', outAt(p)] as [name: 'ring-fald', at: number])))]
    for (const [name, from] of cues) {
      const key = `${name}${from}`
      if (t < from || played.has(key)) continue
      played.add(key)
      if (t < CHAMPAGNE_SECONDS) playFx(name, t - from)
    }
  }
  const lastOut = () => Math.max(0, ...now.map(outAt))

  return {
    update(teams: Team[], events: ScoreEvent[]) {
      now = pours(teams, events)
      holder = champion(teams, events)?.id ?? null
      if (last < FIRST_POP || plan.size === 0) plan = new Map(now.map((p) => [p.team.id, p.popAt]))
    },
    paint(g, t) {
      const dt = Math.min(0.1, Math.max(0, t - last))
      last = t
      sounds(t)
      const end = show ? lastOut() : 0
      const fighting = show && t > CLASH && t < end
      const quake = Math.max(fighting ? 0.14 + 0.2 * ramp(t, CLASH, 3.5) : 0, show ? hit(t, end, 0.6) : 0)
      g.fillStyle = '#0b0420'
      g.fillRect(0, 0, W, H)
      g.save()
      g.translate(W / 2 + Math.sin(t * 83) * 26 * quake, 800 + Math.cos(t * 71) * 20 * quake)
      const near = 1.03 + (show ? 0.14 * easeInOut(ramp(t, CLASH, 3)) * (1 - easeOut(ramp(t, end, 0.35))) : 0)
      g.scale(near, near)
      g.translate(-W / 2, -800)
      arena(g)
      lights(g, t, t > end)
      const { x, width } = columns(now.length)
      const size = Math.min(0.72, width / 560)
      now.forEach((p, i) => {
        const level = levels.get(p.team.id) ?? p.share
        levels.set(p.team.id, level + (p.share - level) * (1 - Math.exp(-dt * 5)))
        place(g, t, p, i, x(i), size, width, mix(LOW, HIGH, level), t - outAt(p))
      })
      if (show) cloud(g, t, end)
      g.restore()
      if (t < end + 6) {
        confetti(g, t, end, 130)
        for (let i = 0; i < 5; i++) burst(g, 120 + rnd(i + 60) * 1680, 150 + rnd(i + 70) * 260, ramp(t, end + 0.5 + i * 0.3, 1.1), 30, 280, i + 60)
      }
      if (show) flash(g, t, end, 0.25)
    },
  }

  function place(g: G, t: number, p: Pour, i: number, x: number, size: number, width: number, height: number, s: number) {
    const look = fighterOf(p.team, i)
    const side = x < W / 2 ? 1 : -1
    if (show && s < 0) {
      // Før kampen: de står og måler hinanden og stormer så ind mod midten
      if (t > CLASH + 0.1) return
      const run = easeIn(ramp(t, CLASH - 0.35, 0.4))
      const enter = (1 - back(ramp(t, 0.05 + i * 0.08, 0.5))) * 700
      at(g, mix(x, CLOUD_X, run), MAT + 20 + enter - 14 * pulse(t, 0.42), [side * size, size], 0, () => fighter(g, look, 'klar'))
      return
    }
    const land = show ? FLIGHT : 0
    const rise = show ? back(ramp(s, 0, FLIGHT)) : easeOut(ramp(s, 0, 0.35))
    const top = FLOOR - height * rise
    podium(g, p, x, top, Math.min(430, width * 0.86), s)

    const fly = show ? ramp(s, 0, FLIGHT) : 1
    const beaten = !p.leads && p.share === Math.min(...now.map((q) => q.share))
    const bounce = s > land ? 40 * Math.abs(Math.sin(Math.PI * ramp(s, land, 0.35))) * (1 - ramp(s, land, 0.35)) : 0
    const fx = mix(CLOUD_X, x, easeOut(fly))
    const arc = 260 * Math.sin(Math.PI * fly)
    if (beaten) {
      // Ligger fladt med stjerner om hovedet
      const small = Math.min(size, width / 720)
      const turn = mix(-TAU * 1.25 * side, 0, fly)
      at(g, fx, mix(CLOUD_Y, top - 112 * small, fly) - arc - bounce, [side * small, small], turn, () => at(g, -310, 0, 1, Math.PI / 2, () => fighter(g, look, 'loeft')))
      if (fly === 1)
        for (let k = 0; k < 5; k++) {
          const a = t * 3 + (k / 5) * TAU
          star(g, x + side * 215 * small + Math.cos(a) * 110 * small, top - 250 * small + Math.sin(a) * 30 * small, 30 * small, k % 2 ? YELLOW : '#ffffff')
        }
    } else {
      const cheer = p.leads && fly === 1
      const hop = cheer ? 22 * Math.abs(Math.sin(t * 4.2 + i)) : 0
      at(g, fx, mix(CLOUD_Y + 200, top + 4, fly) - arc - bounce - hop, [side * size, size], (1 - fly) * TAU * side, () => fighter(g, look, cheer ? 'jubel' : 'klar'))
      if (p.team.id === holder) {
        // Bæltet falder ned i hænderne på mesteren
        const drop = show ? easeIn(ramp(s, FLIGHT + 0.25, 0.4)) : 1
        const caught = show ? hit(s, FLIGHT + 0.65, 0.35) : 0
        if (s > land) at(g, x, mix(-200, top - 685 * size - hop, drop) + 26 * caught, 0.56 * size * (1 + 0.15 * caught), 0.05 * Math.sin(t * 3), () => belt(g))
      }
    }
    if (beaten && p.team.id === holder && s > land) at(g, x, top - 320 * size, 0.5 * size, 0, () => belt(g))
  }
}

/** Skamlen i holdets farve med billede og point. Navnet står på ringens kant. */
function podium(g: G, p: Pour, x: number, top: number, w: number, s: number) {
  const tall = FLOOR + 14 - top
  if (tall < 4) return
  at(g, x, top, 1, 0, () => {
    shape(g, p.team.color, () => g.roundRect(-w / 2, 0, w, tall, 14), 10)
    g.fillStyle = '#12052bd9'
    g.fillRect(-w / 2 + 14, 14, w - 28, Math.max(0, tall - 24))
    shape(g, '#ffffff', () => g.roundRect(-w / 2 - 14, -12, w + 28, 26, 10), 8)
  })
  const show = ramp(s, 0.25, 0.3)
  if (show <= 0) return
  const box = Math.min(84, w * 0.27)
  const y = top + 70
  at(g, x - w * 0.27, y, back(show), 0, () => badge(g, p.team, box))
  const value = String(Math.round(p.score * easeOut(ramp(s, 0.35, 0.9))))
  at(g, x + w * 0.17, y + 3, back(show), 0, () => neonText(g, value, Math.min(84, (w * 0.5) / Math.max(1.3, value.length * 0.85)), p.team.color, 'center'))
  for (const l of neonName(g, p.team, w * 1.16)) at(g, x, l.y - 4, 1, 0, () => neonText(g, l.text, l.px, p.team.color, 'center'))
}

function badge(g: G, team: Team, size: number) {
  const photo = team.photoUrl ? photoOf(team.photoUrl) : null
  sprite(g, ['ringbillede', team.id, team.name, team.color, team.photoUrl?.slice(-24), !!photo, size, document.fonts.check(RETRO(40))].join('|'), size + 12, 2, (q) => {
    q.beginPath()
    q.roundRect(-size / 2, -size / 2, size, size, 12)
    q.fillStyle = team.color
    q.fill()
    q.save()
    q.clip()
    if (photo) {
      const k = Math.min(photo.naturalWidth, photo.naturalHeight)
      q.drawImage(photo, (photo.naturalWidth - k) / 2, (photo.naturalHeight - k) / 2, k, k, -size / 2, -size / 2, size, size)
    } else {
      q.fillStyle = '#1a0b2e'
      q.font = RETRO(size * 0.6)
      q.textAlign = 'center'
      q.textBaseline = 'middle'
      q.fillText(team.name.trim().charAt(0).toUpperCase() || '?', 0, size * 0.04)
    }
    q.restore()
    q.strokeStyle = '#fff'
    q.lineWidth = 5
    q.stroke()
  })
}

/** Ringens kant er mørk under navnene, og lyskeglerne svinger hurtigere, når mesteren er fundet. */
function lights(g: G, t: number, won: boolean) {
  for (const [i, color] of ['#ff2bd6', '#00f0ff', '#ffe14d', '#ff2bd6'].entries()) {
    g.globalAlpha = won ? 0.3 : 0.18
    at(g, 330 + i * 420, -40, 1, 0.22 * Math.sin(t * (won ? 1.6 : 0.8) + i * 1.9), () =>
      sprite(g, `ringlys${color}`, [700, 2200], 0.3, (q) => {
        const k = q.createLinearGradient(0, 0, 0, 1060)
        k.addColorStop(0, color)
        k.addColorStop(1, `${color}00`)
        q.fillStyle = k
        q.beginPath()
        q.moveTo(-24, 0)
        q.lineTo(24, 0)
        q.lineTo(240, 1080)
        q.lineTo(-240, 1080)
        q.fill()
      }),
    )
  }
  g.globalAlpha = 1
  g.fillStyle = '#12052b'
  g.fillRect(-80, 992, W + 160, 120)
}

/** Støvskyen, hvor alle slås. Næver, støvler og masker stikker ud et øjeblik ad gangen. */
const cloudTeams = ['#ff3fa8', '#16c7d8', '#ffd21f', '#ff7a1a']
function cloud(g: G, t: number, end: number) {
  const gone = ramp(t, end, 0.45)
  if (t < CLASH || gone >= 1) return
  const grow = back(ramp(t, CLASH, 0.3)) * (1 + 0.05 * Math.sin(t * 23)) * (1 + 0.22 * ramp(t, CLASH, 3.6))
  g.save()
  at(g, CLOUD_X, CLOUD_Y, grow * (1 + 0.3 * easeOut(gone)), 0, () => {
    if (gone === 0)
      for (let k = 0; k < 7; k++) {
        const beat = t * 3.4 + k / 7
        const turn = Math.floor(beat)
        const out = Math.sin(Math.PI * clamp((beat - turn) * 1.25))
        const a = rnd(turn * 7 + k) * TAU
        const color = cloudTeams[(turn + k) % cloudTeams.length]
        const skin = SKIN[(turn + k) % SKIN.length]
        at(g, Math.cos(a) * 250, Math.sin(a) * 165, 1, a, () => {
          const far = 190 * out
          if (k % 3 === 0) {
            limb(g, skin, 58, [-60, 0, far, 0])
            shape(g, color, () => g.roundRect(far - 30, -46, 74, 92, 26))
          } else if (k % 3 === 1) {
            limb(g, skin, 54, [-60, 0, far, 0])
            shape(g, skin, () => g.arc(far + 14, 0, 42, 0, TAU))
          } else at(g, far * 0.8, 0, 0.95, -a, () => paintMask(g, { mask: color, trim: '#ffffff', skin }))
        })
      }
    const puffs = Array.from({ length: 15 }, (_, k) => {
      const a = (k / 15) * TAU + t * 0.9
      const wob = 1 + 0.13 * Math.sin(t * 17 + k * 2.3)
      const far = 1 + 2.2 * easeOut(gone) // skyen sprænges i totter, der skrumper ind
      return [Math.cos(a) * 205 * wob * far, Math.sin(a) * 125 * wob * far, (88 + 30 * rnd(k)) * (1 - gone)]
    })
    for (const [color, edge] of [['#1a0630', 10], ['#f3eaff', 0]] as const) {
      g.fillStyle = color
      if (gone === 0) {
        g.beginPath()
        g.ellipse(0, 0, 230 + edge, 150 + edge, 0, 0, TAU)
        g.fill()
      }
      for (const [x, y, r] of puffs) {
        g.beginPath()
        g.arc(x, y, r + edge, 0, TAU)
        g.fill()
      }
    }
    if (gone > 0) return
    // Krøller inde i skyen
    g.strokeStyle = '#b79bdc'
    g.lineWidth = 11
    g.lineCap = 'round'
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 - t * 2.2
      const d = 50 + k * 22
      g.beginPath()
      g.arc(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.75, 30, a, a + 3.6)
      g.stroke()
    }
  })
  for (let k = 0; k < 9; k++) {
    const u = (t * 1.9 + k / 9) % 1
    const a = rnd(k + Math.floor(t * 1.9 + k / 9) * 11) * TAU
    star(g, CLOUD_X + Math.cos(a) * (290 + 330 * u), CLOUD_Y + Math.sin(a) * (190 + 190 * u), 62 * (1 - u), k % 2 ? YELLOW : '#ffffff')
  }
  g.restore()
}
