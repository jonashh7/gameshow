import { at, back, clamp, CYAN, easeIn, easeOut, type G, H, hit, mix, PINK, pulse, PURPLE, ramp, RETRO, rnd, sprite, TAU, W, YELLOW } from './draw'
import { ring, sparks, widthOf } from './stage'
import { INK, limb, shape } from './toon'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
const BEAT = 0.4314
const START = 0.15
/** "Har du ordet i din magt?" */
const ASK = [0.28, 0.42, 0.6, 1.1, 1.28, 1.6]
/** "Nu er det tid til", og så slaget før pausen */
const NOW = [2.7, 2.92, 3.05, 3.38, 3.82, 4.28]
/** Holdet fatter det i pausen, lige før navnet */
const GOT_IT = 4.45
/** Hvert ord giver en ny bevægelse, og til sidst jubles der */
const MOVES = [...ASK, ...NOW, GOT_IT + 0.14]
const KORT = 5.06
const SAGT = 5.73
const DROP = 6.19
const ENDS = [6.42, 6.65]
/** Trommerne i optakten */
const DRUMS = [START, 0.81, 1.68, 2.34, 4.28]

const ORANGE = '#ff8a3d'
const TEAL = '#17b8b4'

interface Look {
  skin: string
  hair: string
  style: 'krøller' | 'hanekam' | 'pandehår' | 'fladt'
  top: string
  band?: string
}
const PLAYER: Look = { skin: '#f4ad7f', hair: '#ffb32e', style: 'krøller', top: '#ff4fa3', band: '#2de2e6' }
const TEAM: Look[] = [
  { skin: '#8f5636', hair: '#24123a', style: 'fladt', top: '#ffd84a' },
  { skin: '#f7c39c', hair: '#ff3d7f', style: 'hanekam', top: '#2de2e6' },
  { skin: '#d9935f', hair: '#6a35d9', style: 'pandehår', top: '#ff8a3d' },
  { skin: '#f2b48c', hair: '#8a3a1c', style: 'krøller', top: '#a06bff', band: '#ff4fa3' },
]

/** Ansigtets udtryk. Alle tal går fra 0 til 1, og `look` går fra -1 (venstre) til 1 (højre). */
interface Mood {
  open?: number
  shut?: number
  doubt?: number
  look?: number
}

/** Kort sagt: en deltager forklarer på livet løs, holdet fatter det til sidst, og så bliver rundens navn råbt ud. */
export function drawKortSagt(g: G, t: number, title: string) {
  const beat = pulse(t - START, BEAT)
  const drop = hit(t, DROP, 0.45)
  const end = Math.max(...ENDS.map((at) => hit(t, at, 0.3)))
  const shout = Math.max(hit(t, KORT, 0.35), hit(t, SAGT, 0.35))
  const drum = Math.max(...DRUMS.map((at) => hit(t, at, 0.25)))
  g.save()
  const quake = Math.max(drop, 0.8 * shout, 0.6 * end, 0.15 * drum)
  g.translate(Math.sin(t * 91) * 20 * quake, Math.cos(t * 77) * 14 * quake)
  if (t < KORT) explain(g, t, beat, drum)
  else {
    rays(g, t)
    shoutOut(g, t, beat, Math.max(drop, end))
  }
  bulbs(g, t, beat)
  words(g, t, title, beat, Math.max(drop, end))
  sparks(g, t - DROP)
  const light = Math.max(0.7 * drop, 0.6 * hit(t, KORT, 0.2), 0.3 * end)
  if (light > 0.01) {
    g.fillStyle = `rgba(255,255,255,${light})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
  if (t < 0.25) {
    g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, t) / 0.25})`
    g.fillRect(0, 0, W, H)
  }
}

/** Studiet: deltageren fægter med armene, og holdet er lost, til det endelig går op for dem. */
function explain(g: G, t: number, beat: number, drum: number) {
  const zoom = 1 + 0.07 * ramp(t, 0, KORT) + 0.015 * drum
  g.save()
  g.translate(W / 2, 620)
  g.scale(zoom, zoom)
  g.translate(-W / 2, -620)
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'studie', [W + 80, H + 80], 1, paintStudio))
  // Holdet bag deres pult
  TEAM.forEach((look, i) => {
    const got = back(ramp(t, GOT_IT + [0.24, 0, 0.12, 0.36][i], 0.18))
    const doubt = back(ramp(t, 0.7 + i * 0.28, 0.25)) * (1 - clamp(got))
    const no = Math.sin((t - 1.7) * 17 + i) * ramp(t, 1.75, 0.2) * (1 - ramp(t, 2.6, 0.3))
    // De gætter løs i anden halvdel
    const guess = t > 2.9 && t < GOT_IT ? 0.3 * Math.max(0, Math.sin(t * 9 + i * 1.9)) : 0
    const x = 1040 + i * 205
    const y = 592 + (i % 2) * 26 - 8 * beat - 46 * got
    if (got > 0) for (const s of [-1, 1]) {
      const hand = mix(0, -205, got)
      for (let f = 0; f < 3; f++) limb(g, look.skin, 13, [x + s * 78, y + hand, x + s * (64 + f * 16), y + hand - 40], 6)
      limb(g, look.skin, 30, [x + s * 86, y + 60 + hand * 0.6, x + s * 78, y + hand], 7)
      limb(g, look.top, 42, [x + s * 70, y + 230, x + s * 92, y + 90 + hand * 0.5], 7)
    }
    limb(g, look.skin, 38, [x, y + 70, x, y + 112], 7)
    shape(g, look.top, () => g.roundRect(x - 84, y + 108, 168, 220, 46), 8)
    at(g, x, y, 0.4, 0.1 * doubt * (i % 2 ? 1 : -1) + 0.05 * no, () => person(g, look, { doubt, open: Math.max(guess, 0.7 * clamp(got)), look: -1 + 0.5 * no }))
  })
  at(g, 1350, 850, 1, 0, () => sprite(g, 'pult', [980, 420], 1.1, paintDesk))
  player(g, 440, 985, t)
  ASK.forEach((from, i) => {
    if (t < from) return
    // Hver boble får en ny forklaring i sangens anden halvdel
    const fresh = t >= NOW[i]
    const k = back(ramp(t, fresh ? NOW[i] : from, 0.22))
    const [x, y] = [[790, 330], [1010, 190], [1260, 300], [1490, 170], [1680, 330], [800, 610]][i]
    const way = fresh ? 1 : clamp(k)
    at(g, mix(540, x, way), mix(400, y, way) + 7 * Math.sin(t * 5 + i), (fresh ? mix(0.5, 0.86, k) : 0.86 * k) * (t >= GOT_IT ? 1 - easeIn(ramp(t, GOT_IT + i * 0.05, 0.16)) : 1), 0.05 * Math.sin(t * 6 + i * 2), () => bubble(g, fresh ? i + 6 : i))
  })
  g.restore()
}

/** Hvor hænderne er for hvert ord, set fra fødderne. */
const POSES = [
  [-150, -330, 170, -330],
  [-250, -660, 260, -640],
  [-285, -440, 150, -690],
  [-130, -690, 300, -470],
  [-300, -540, 300, -540],
  [-90, -300, 250, -700],
  [-260, -690, 330, -560],
  [-290, -400, 110, -360],
  [-120, -700, 210, -700],
  [-300, -560, 320, -380],
  [-110, -320, 130, -690],
  [-280, -660, 300, -660],
  [-190, -420, 330, -500],
  [-240, -700, 240, -700],
]

function player(g: G, x: number, y: number, t: number) {
  const n = MOVES.filter((from) => t >= from).length
  const k = n ? back(ramp(t, MOVES[n - 1], 0.16)) : 1
  const from = POSES[Math.max(0, n - 1)]
  const [lx, ly, rx, ry] = POSES[n].map((v, i) => mix(from[i], v, k) + 9 * Math.sin(t * 19 + i * 2))
  const hop = n ? 34 * Math.sin(Math.PI * ramp(t, MOVES[n - 1], 0.2)) : 0
  at(g, x, y, 1, 0, () => {
    g.fillStyle = '#1a063055'
    g.beginPath()
    g.ellipse(0, 4, 190, 20, 0, 0, TAU)
    g.fill()
  })
  at(g, x, y - hop, 1, 0.03 * Math.sin(t * 9), () => {
    // Leggings, benvarmere og sko
    for (const s of [-1, 1]) {
      limb(g, PURPLE, 62, [s * 40, -270, s * 66, -150, s * 78, -44])
      limb(g, YELLOW, 74, [s * 71, -112, s * 77, -62])
      shape(g, '#ffffff', () => {
        g.moveTo(s * 40, -40)
        g.lineTo(s * 112, -40)
        g.quadraticCurveTo(s * 176, -24, s * 174, 0)
        g.lineTo(s * 40, 0)
      })
    }
    // Stor trøje med skulderpuder og bælte
    shape(g, PLAYER.top, () => {
      g.moveTo(-60, -470)
      g.quadraticCurveTo(-140, -472, -150, -420)
      g.lineTo(-104, -230)
      g.lineTo(104, -230)
      g.lineTo(150, -420)
      g.quadraticCurveTo(140, -472, 60, -470)
    })
    shape(g, '#2de2e6', () => {
      g.moveTo(-128, -350)
      g.lineTo(-60, -400)
      g.lineTo(10, -350)
      g.lineTo(76, -400)
      g.lineTo(130, -350)
      g.lineTo(122, -316)
      g.lineTo(76, -362)
      g.lineTo(10, -312)
      g.lineTo(-60, -362)
      g.lineTo(-120, -316)
    }, 6)
    shape(g, INK, () => g.rect(-106, -262, 212, 30), 4)
    limb(g, PLAYER.skin, 60, [0, -480, 0, -455])
    at(g, 0, -610, 0.52, 0.05 * Math.sin(t * 13), () => person(g, PLAYER, { open: 0.25 + 0.35 * Math.abs(Math.sin(t * 15)), look: 1 }))
    arm(g, -1, lx, ly, () => at(g, -8, -40, 1, -0.18, () => card(g, 0)))
    arm(g, 1, rx, ry)
  })
}

function arm(g: G, side: number, x: number, y: number, holds?: () => void) {
  const sx = side * 122
  const ex = (sx + x) / 2 + side * 46
  const ey = (-425 + y) / 2 + 52
  const wx = mix(ex, x, 0.55)
  const wy = mix(ey, y, 0.55)
  limb(g, PLAYER.skin, 40, [wx, wy, x, y])
  limb(g, PLAYER.top, 66, [sx, -425, ex, ey, wx, wy])
  const angle = Math.atan2(y - wy, x - wx) + Math.PI / 2
  const fingers = (i: number) => limb(g, PLAYER.skin, 17, [0, 0, (i - 1.5) * 22, -52 + Math.abs(i - 1.5) * 8], 7)
  at(g, x, y, 1, angle, () => {
    if (!holds) for (let i = 0; i < 4; i++) fingers(i)
  })
  if (holds) at(g, x, y, 1, 0, holds)
  at(g, x, y, 1, angle, () => {
    limb(g, PLAYER.skin, 46, [0, 4, 0, -8], 7)
    limb(g, PLAYER.skin, 17, [-side * 14, 0, -side * 42, -18], 7)
  })
}

/** Et ordkort. Ordet er streget over, så ingen kan smugkigge. */
function card(g: G, color: number) {
  sprite(g, `kort${color}`, [170, 220], 1.4, (own) => {
    shape(own, '#ffffff', () => own.roundRect(-68, -92, 136, 184, 16), 8)
    own.fillStyle = [PINK, CYAN, YELLOW, PURPLE][color]
    own.beginPath()
    own.roundRect(-54, -78, 108, 60, 8)
    own.fill()
    own.fillStyle = INK
    own.fillRect(-50, 6, 100, 24)
    own.globalAlpha = 0.25
    own.fillRect(-50, 46, 100, 8)
    own.fillRect(-50, 62, 66, 8)
  })
}

/** Navnet bliver råbt ud, og holdet springer op og jubler. */
function shoutOut(g: G, t: number, beat: number, thump: number) {
  const settle = easeOut(ramp(t, DROP, 0.4))
  const open = t < DROP + 0.5 ? Math.max(0.75, 1 - 0.5 * ((t < SAGT ? t - KORT : t - SAGT) / 0.6)) : 0.42 + 0.12 * beat
  const up = back(ramp(t, DROP - 0.05, 0.35))
  for (const front of [false, true]) TEAM.forEach((look, i) => {
    const side = i < 2 ? -1 : 1
    const far = i === 0 || i === 3
    const jump = 46 * Math.abs(Math.sin((t - DROP) * (Math.PI / BEAT) + (far ? 0.5 : 0)))
    at(g, W / 2 + side * (far ? 765 : 490), mix(1500, far ? 830 : 890, up) - (up > 0.9 ? jump : 0), 0.62, side * 0.06, () => {
      if (front) {
        shape(g, look.top, () => g.roundRect(-230, 330, 460, 500, 110), 16)
        person(g, look, { open: 0.5 + 0.3 * beat, look: -side })
        return
      }
      // Armene er i vejret bag hovederne
      const wave = 24 * Math.sin(t * 11 + i)
      for (const s of [-1, 1]) {
        for (let f = 0; f < 3; f++) limb(g, look.skin, 28, [s * 285 + wave, -330, s * (250 + f * 38) + wave, -420], 12)
        limb(g, look.skin, 70, [s * 325, -180, s * 285 + wave, -320], 14)
        limb(g, look.top, 96, [s * 190, 420, s * 380, 200, s * 325, -150], 14)
      }
    })
  })
  at(g, W / 2, mix(590, 730, settle), mix(1.4, 0.98, settle) * (1 + 0.03 * thump), 0.03 * Math.sin(t * 6), () => {
    shape(g, PLAYER.top, () => g.roundRect(-330, 300, 660, 600, 150), 14)
    person(g, PLAYER, { open, shut: t < DROP + 0.5 ? 1 : 0, look: 0 })
  })
  cards(g, t - DROP)
}

/** Kortene regner ned over scenen. */
function cards(g: G, s: number) {
  if (s < 0) return
  for (let i = 0; i < 22; i++) {
    const y = -160 - rnd(i) * 1100 + s * (430 + rnd(i + 40) * 260)
    if (y > H + 160) continue
    at(g, rnd(i + 80) * W + 40 * Math.sin(s * 3 + i), y, [0.8 * Math.cos(s * 4 + i * 2), 0.8], Math.sin(s * 2 + i) * 0.6, () => card(g, i % 4))
  }
}

/** Et hoved med hår. 0,0 er midt i ansigtet, og hovedet er cirka 520 højt. */
function person(g: G, l: Look, m: Mood) {
  const { open = 0, shut = 0, doubt = 0, look = 0 } = m
  sprite(g, `bag${l.hair}${l.style}`, [1100, 1000], 1, (own) => paintHair(own, l))
  const chin = 235 + 90 * open
  const wide = 205
  const parts = () => {
    g.beginPath()
    g.moveTo(-wide, -90)
    g.bezierCurveTo(-wide, -300, wide, -300, wide, -90)
    g.bezierCurveTo(wide + 12, 90, 150, chin, 0, chin)
    g.bezierCurveTo(-150, chin, -wide - 12, 90, -wide, -90)
    for (const s of [-1, 1]) {
      g.moveTo(s * wide + 44, -10)
      g.ellipse(s * wide, -10, 44, 56, 0, 0, TAU)
    }
  }
  // Øreringene hænger bag kinderne
  if (l.style === 'krøller') for (const s of [-1, 1]) {
    g.strokeStyle = INK
    g.lineWidth = 26
    g.beginPath()
    g.arc(s * (wide + 34), 84, 40, 0, TAU)
    g.stroke()
    g.strokeStyle = YELLOW
    g.lineWidth = 12
    g.stroke()
  }
  g.lineJoin = 'round'
  g.strokeStyle = INK
  g.lineWidth = 30
  parts()
  g.stroke()
  g.fillStyle = l.skin
  g.fill()
  g.fillStyle = '#ff3d7f66'
  for (const s of [-1, 1]) {
    g.beginPath()
    g.ellipse(s * 140, 62, 44, 28, 0, 0, TAU)
    g.fill()
  }
  for (const s of [-1, 1]) at(g, s * 92, -60, [s, 1], 0, () => {
    g.lineCap = 'round'
    if (shut) {
      g.strokeStyle = INK
      g.lineWidth = 20
      g.beginPath()
      g.moveTo(52, -46)
      g.lineTo(-36, 0)
      g.lineTo(52, 40)
      g.stroke()
    } else {
      shape(g, '#ffffff', () => g.ellipse(0, 0, 60, 70, 0, 0, TAU), 12)
      g.fillStyle = INK
      g.beginPath()
      g.arc(s * look * 26, 6, 27, 0, TAU)
      g.fill()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(s * look * 26 + s * -9, -4, 9, 0, TAU)
      g.fill()
      // Øjenskygge
      g.save()
      g.beginPath()
      g.ellipse(0, 0, 60, 70, 0, 0, TAU)
      g.clip()
      g.fillStyle = l.style === 'fladt' ? l.skin : l.band ?? TEAL
      g.fillRect(-90, -120, 180, 86)
      g.fillStyle = INK
      g.fillRect(-90, -36, 180, 10)
      g.restore()
    }
    // Bryn: det ene løftes, når holdet er i tvivl
    g.strokeStyle = INK
    g.lineWidth = 22
    g.beginPath()
    const lift = -112 - 20 * open - (s > 0 ? 46 : -18) * doubt
    g.moveTo(-44, lift + 14)
    g.quadraticCurveTo(10, lift - 24, 58, lift + 12)
    g.stroke()
  })
  g.strokeStyle = INK
  g.lineWidth = 12
  g.beginPath()
  g.moveTo(-18, 34)
  g.quadraticCurveTo(0, 54, 20, 34)
  g.stroke()
  mouth(g, open, doubt, chin)
}

function mouth(g: G, open: number, doubt: number, chin: number) {
  if (open < 0.08) {
    g.lineWidth = 18
    g.strokeStyle = INK
    g.beginPath()
    g.moveTo(-66, 128)
    g.quadraticCurveTo(0, 128 + 40 * (1 - 2 * doubt), 66, 128 - 24 * doubt)
    g.stroke()
    return
  }
  const w = 62 + 78 * open
  const top = 82
  const low = Math.min(chin - 18, top + 40 + 235 * open)
  const hole = () => {
    g.moveTo(-w, top + 12)
    g.quadraticCurveTo(0, top - 26, w, top + 12)
    g.bezierCurveTo(w + 10, low - 10, w * 0.5, low, 0, low)
    g.bezierCurveTo(-w * 0.5, low, -w - 10, low - 10, -w, top + 12)
  }
  shape(g, '#5a0620', hole, 18)
  g.save()
  g.beginPath()
  hole()
  g.clip()
  g.fillStyle = '#ff6f8f'
  g.beginPath()
  g.ellipse(0, low + 6, w * 0.72, 30 + 50 * open, 0, 0, TAU)
  g.fill()
  g.fillStyle = '#fff'
  g.fillRect(-w, top - 30, w * 2, 48 + 14 * open)
  g.restore()
}

/** Håret bag ansigtet. Pandebåndet og de forreste lokker er med, så de rager op over panden. */
function paintHair(g: G, l: Look) {
  if (l.style === 'krøller') {
    const curls = [[-250, 150, 105], [250, 150, 105], [-300, 0, 120], [300, 0, 120], [-290, -160, 130], [290, -160, 130], [-190, -290, 135], [190, -290, 135], [0, -330, 150], [0, -180, 220]]
    for (const edge of [15, 0]) {
      g.fillStyle = edge ? INK : l.hair
      for (const [x, y, r] of curls) {
        g.beginPath()
        g.arc(x, y, r + edge, 0, TAU)
        g.fill()
      }
    }
    g.strokeStyle = '#ffffff55'
    g.lineWidth = 14
    g.lineCap = 'round'
    for (const [x, y, r] of curls.slice(2, 9)) {
      g.beginPath()
      g.arc(x, y, r * 0.6, -2.4, -1)
      g.stroke()
    }
    if (l.band) shape(g, l.band, () => {
      g.moveTo(-228, -120)
      g.bezierCurveTo(-220, -330, 220, -330, 228, -120)
      g.lineTo(200, -90)
      g.lineTo(-200, -90)
    }, 14)
  } else if (l.style === 'hanekam') {
    shape(g, l.hair, () => {
      g.moveTo(-90, -200)
      ;[[-150, -390], [-70, -330], [-60, -470], [0, -350], [60, -470], [70, -330], [150, -390], [90, -200]].forEach(([x, y]) => g.lineTo(x, y))
    }, 15)
  } else if (l.style === 'fladt') {
    shape(g, l.hair, () => {
      g.moveTo(-222, -40)
      g.lineTo(-236, -400)
      g.quadraticCurveTo(0, -440, 236, -400)
      g.lineTo(222, -40)
    }, 15)
  } else {
    shape(g, l.hair, () => {
      g.moveTo(-250, 190)
      g.quadraticCurveTo(-330, -360, 0, -350)
      g.quadraticCurveTo(330, -360, 250, 190)
      g.quadraticCurveTo(200, 230, 150, 190)
      g.lineTo(-150, 190)
      g.quadraticCurveTo(-200, 230, -250, 190)
    }, 15)
  }
}

/** Forklaringerne er billeder, så ingen af rundens ord bliver røbet. */
function bubble(g: G, i: number) {
  sprite(g, `forklaring${i}`, 300, 1.3, (own) => {
    shape(own, '#ffffff', () => {
      own.moveTo(-60, 78)
      own.lineTo(-96, 132)
      own.lineTo(-12, 92)
      own.bezierCurveTo(90, 100, 132, 50, 130, -10)
      own.bezierCurveTo(128, -86, 60, -112, 0, -112)
      own.bezierCurveTo(-76, -112, -130, -76, -130, -8)
      own.bezierCurveTo(-130, 40, -100, 68, -60, 78)
    }, 11)
    own.translate(0, -8)
    PICTURES[i](own)
  })
}

const PICTURES: ((g: G) => void)[] = [
  // Ananas
  (g) => {
    for (const x of [-34, 0, 34]) shape(g, '#1fbf6b', () => {
      g.moveTo(-14, -28)
      g.lineTo(x, -84)
      g.lineTo(14, -28)
    }, 6)
    shape(g, YELLOW, () => g.ellipse(0, 18, 38, 50, 0, 0, TAU), 7)
    g.lineWidth = 5
    g.beginPath()
    for (const d of [-22, 0, 22]) {
      g.moveTo(-30, 18 + d + 14)
      g.lineTo(30, 18 + d - 14)
    }
    g.stroke()
  },
  // Ghettoblaster
  (g) => {
    shape(g, INK, () => g.roundRect(-56, -62, 112, 30, 12), 4)
    shape(g, '#ffffff', () => g.roundRect(-40, -50, 80, 24, 6), 2)
    shape(g, PINK, () => g.roundRect(-82, -34, 164, 88, 12), 7)
    for (const x of [-46, 46]) shape(g, CYAN, () => g.arc(x, 12, 26, 0, TAU), 7)
    shape(g, YELLOW, () => g.rect(-14, -10, 28, 20), 5)
  },
  // Lyn
  (g) => shape(g, YELLOW, () => [[18, -84], [-48, 14], [-6, 14], [-22, 78], [50, -24], [8, -24]].forEach(([x, y]) => g.lineTo(x, y)), 8),
  // Fisk
  (g) => {
    shape(g, ORANGE, () => {
      g.moveTo(-76, -36)
      g.lineTo(-28, 0)
      g.quadraticCurveTo(24, -66, 82, 0)
      g.quadraticCurveTo(24, 66, -28, 0)
      g.lineTo(-76, 36)
    }, 8)
    g.fillStyle = INK
    g.beginPath()
    g.arc(46, -8, 8, 0, TAU)
    g.fill()
  },
  // Paraply
  (g) => {
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, 58)
    g.quadraticCurveTo(0, 78, 24, 66)
    g.stroke()
    shape(g, PURPLE, () => {
      g.arc(0, 4, 80, Math.PI, TAU)
      g.quadraticCurveTo(54, -20, 27, 4)
      g.quadraticCurveTo(0, -20, -27, 4)
      g.quadraticCurveTo(-54, -20, -80, 4)
    }, 8)
  },
  // Sko med vinger på farten: rulleskøjte
  (g) => {
    for (const x of [-34, 40]) shape(g, YELLOW, () => g.arc(x, 58, 17, 0, TAU), 7)
    shape(g, CYAN, () => {
      g.moveTo(-52, -70)
      g.lineTo(4, -70)
      g.lineTo(8, -20)
      g.quadraticCurveTo(68, -14, 68, 36)
      g.lineTo(-52, 36)
    }, 8)
  },
  // Is
  (g) => {
    shape(g, ORANGE, () => [[-32, 2], [32, 2], [0, 82]].forEach(([x, y]) => g.lineTo(x, y)), 7)
    shape(g, PINK, () => g.arc(0, -24, 42, 0, TAU), 7)
    shape(g, '#e0245e', () => g.arc(4, -72, 13, 0, TAU), 6)
  },
  // Hjerte
  (g) => shape(g, '#ff2f6d', () => {
    g.moveTo(0, 66)
    g.bezierCurveTo(-120, -14, -66, -96, 0, -38)
    g.bezierCurveTo(66, -96, 120, -14, 0, 66)
  }, 8),
  // Nøgle
  (g) => {
    shape(g, YELLOW, () => [[-20, -12], [82, -12], [82, 34], [62, 34], [62, 12], [44, 12], [44, 28], [26, 28], [26, 12], [-20, 12]].forEach(([x, y]) => g.lineTo(x, y)), 7)
    shape(g, YELLOW, () => g.arc(-44, 0, 36, 0, TAU), 7)
    shape(g, '#ffffff', () => g.arc(-50, 0, 13, 0, TAU), 6)
  },
  // Ballon
  (g) => {
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(0, 34)
    g.quadraticCurveTo(22, 54, 0, 82)
    g.stroke()
    shape(g, CYAN, () => g.ellipse(0, -24, 46, 56, 0, 0, TAU), 8)
    shape(g, CYAN, () => [[0, 30], [-12, 46], [12, 46]].forEach(([x, y]) => g.lineTo(x, y)), 5)
  },
  // Solbriller
  (g) => {
    g.lineWidth = 12
    g.beginPath()
    g.moveTo(-84, -20)
    g.lineTo(84, -20)
    g.stroke()
    for (const s of [-1, 1]) shape(g, PINK, () => {
      g.moveTo(s * 10, -20)
      g.lineTo(s * 78, -20)
      g.quadraticCurveTo(s * 80, 42, s * 44, 40)
      g.quadraticCurveTo(s * 10, 38, s * 10, -20)
    }, 8)
  },
  // Kaktus
  (g) => {
    limb(g, '#1fbf6b', 18, [0, 10, -42, 10, -42, -26], 6)
    limb(g, '#1fbf6b', 18, [0, -8, 42, -8, 42, -44], 6)
    limb(g, '#1fbf6b', 32, [0, 40, 0, -58], 7)
    shape(g, ORANGE, () => [[-38, 38], [38, 38], [28, 80], [-28, 80]].forEach(([x, y]) => g.lineTo(x, y)), 7)
  },
]

/** Studievæg med 80'er-mønster og et gulv i neon. */
function paintStudio(g: G) {
  g.translate(-W / 2, -H / 2)
  const wall = g.createLinearGradient(0, 0, W, H)
  wall.addColorStop(0, '#ff5fa8')
  wall.addColorStop(1, '#7a3cf0')
  g.fillStyle = wall
  g.fillRect(-60, -60, W + 120, H + 120)
  g.lineCap = g.lineJoin = 'round'
  for (let i = 0; i < 46; i++) at(g, ((i * 263) % 2000) - 20, 50 + ((i * 149) % 760), 0.8 + rnd(i) * 0.5, rnd(i + 7) * TAU, () => {
    g.globalAlpha = 0.55
    g.strokeStyle = g.fillStyle = ['#ffe14d', '#2de2e6', '#ffffff', '#4a1c9c'][i % 4]
    g.lineWidth = 9
    g.beginPath()
    if (i % 3 === 0) {
      g.moveTo(-50, 0)
      for (let k = 1; k < 6; k++) g.lineTo(-50 + k * 20, k % 2 ? -20 : 0)
      g.stroke()
    } else if (i % 3 === 1) {
      g.moveTo(0, -26)
      g.lineTo(24, 18)
      g.lineTo(-24, 18)
      g.closePath()
      if (i % 2) g.fill()
      else g.stroke()
    } else {
      g.arc(0, 0, 20, 0, TAU)
      if (i % 2) g.fill()
      else g.stroke()
    }
  })
  g.globalAlpha = 1
  const floor = g.createLinearGradient(0, 860, 0, H)
  floor.addColorStop(0, '#2de2e6')
  floor.addColorStop(1, '#0f7f9c')
  g.fillStyle = floor
  g.fillRect(-60, 880, W + 120, 300)
  g.fillStyle = INK
  g.fillRect(-60, 872, W + 120, 12)
}

/** Holdets pult */
function paintDesk(g: G) {
  shape(g, '#2b0d52', () => {
    g.moveTo(-430, -80)
    g.lineTo(430, -80)
    g.lineTo(396, 180)
    g.lineTo(-396, 180)
  }, 12)
  shape(g, YELLOW, () => g.roundRect(-458, -122, 916, 54, 20), 12)
  for (let i = 0; i < 9; i++) shape(g, i % 2 ? PINK : CYAN, () => {
    const x = -352 + i * 88
    g.moveTo(x, -20)
    g.lineTo(x + 38, 48)
    g.lineTo(x, 118)
    g.lineTo(x - 38, 48)
  }, 6)
}

/** Stråler fra midten, som i en tegneserie. */
function rays(g: G, t: number) {
  g.fillStyle = '#ff3d9a'
  g.fillRect(-100, -100, W + 200, H + 200)
  g.fillStyle = '#8f2be0'
  g.beginPath()
  const turn = t * 0.35
  for (let i = 0; i < 16; i++) {
    const a = turn + (i / 16) * TAU
    g.moveTo(W / 2, 620)
    g.lineTo(W / 2 + Math.cos(a) * 1600, 620 + Math.sin(a) * 1600)
    g.lineTo(W / 2 + Math.cos(a + 0.2) * 1600, 620 + Math.sin(a + 0.2) * 1600)
  }
  g.fill()
  ring(g, t - KORT, '#ffffff')
  ring(g, t - DROP, CYAN)
}

/** Pærer langs kanten er uret: de slukkes én for én, til tiden er gået, og blinker så løs. */
function bulbs(g: G, t: number, beat: number) {
  const across = 16
  const down = 8
  const total = 2 * (across + down)
  const gone = ramp(t, START, NOW[5] - START) * total
  for (let i = 0; i < total; i++) {
    const [x, y] = i < across ? [i / across, 0] : i < across + down ? [1, (i - across) / down] : i < 2 * across + down ? [1 - (i - across - down) / across, 1] : [0, 1 - (i - 2 * across - down) / down]
    const on = t < KORT ? i >= gone : (i + Math.floor((t - KORT) / (BEAT / 2))) % 2 === 0
    at(g, 34 + x * (W - 68), 34 + y * (H - 68), on ? 1 + 0.12 * beat : 0.86, 0, () => sprite(g, on ? 'pære' : 'slukket', 90, 1.2, (own) => {
      if (on) {
        const glow = own.createRadialGradient(0, 0, 8, 0, 0, 45)
        glow.addColorStop(0, '#fff3b0')
        glow.addColorStop(1, '#ffe14d00')
        own.fillStyle = glow
        own.fillRect(-45, -45, 90, 90)
      }
      shape(own, on ? '#fff6c2' : '#3a2360', () => own.arc(0, 0, 18, 0, TAU), 6)
    }))
  }
}

/** Ordene flyver ud af munden og lander øverst. */
function words(g: G, t: number, title: string, beat: number, thump: number) {
  if (!document.fonts.check(RETRO(100))) return
  const list = title.toUpperCase().split(' ')
  const full = widthOf(g, title.toUpperCase())
  const size = Math.round(Math.min(240, 1560 / full))
  let left = -full / 2
  list.forEach((word, i) => {
    const x = (left + widthOf(g, word) / 2) * size
    left += widthOf(g, `${word} `)
    const paint = () => sprite(g, `ord${word}${size}`, [widthOf(g, word) * size + 120, size * 1.7], 1, (own) => paintWord(own, word, size, i ? '#2de2e6' : YELLOW)) // gøres klar allerede i optakten, så billedet ikke hakker
    const from = [KORT, SAGT][Math.min(i, 1)]
    if (t < from) return void (t < 0.2 && at(g, W / 2, H / 2, 0.01, 0, paint))
    const k = easeOut(ramp(t, from, 0.2))
    const bounce = 0.012 * beat + 0.07 * thump
    at(g, W / 2 + x * k * (1 + bounce), mix(720, 205, k), mix(0.15, 1, k) + 0.12 * hit(t, from + 0.15, 0.25) + bounce, i ? 0.03 : -0.03, paint)
  })
}

/** Ét ord i tykke bogstaver med mørk kant og skygge. */
function paintWord(g: G, word: string, size: number, color: string) {
  g.font = RETRO(size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.strokeStyle = g.fillStyle = INK
  g.lineWidth = size * 0.2
  for (let d = 0; d <= 16; d += 4) g.strokeText(word, 0, d)
  g.fillText(word, 0, 16)
  g.fillStyle = color
  g.fillText(word, 0, 0)
  g.save()
  g.beginPath()
  g.rect(-W, -size, 2 * W, size * 0.95)
  g.clip()
  g.fillStyle = '#ffffff'
  g.globalAlpha = 0.55
  g.fillText(word, 0, 0)
  g.restore()
}
