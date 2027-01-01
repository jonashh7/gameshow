import { at, back, clamp, CYAN, easeIn, easeInOut, easeOut, type G, H, hit, mix, neon, PINK, pulse, ramp, RETRO, rnd, sprite, TAU, W, YELLOW } from './draw'
import { HORIZON, paintSky, paintSun, palm } from './miami'
import { paintPosters, type Poster } from './posters'
import { ring, sign, sparks, widthOf } from './stage'
import { INK, limb, shape, star } from './toon'
import { arena, fighter, type Fighter } from './wrestling'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
const BEAT = 0.4265
const FIRST = 1.72
/** Fløjtet: tumbleweeden ruller forbi, og kameraet zoomer hårdt ind på den ene, den anden og ud igen */
const WHISTLE = 2.15
const CLOSE = [2.58, 3.22, 3.85]
/** "hvem kan for-stå?": først den enes øjne, så den andens, og på "stå" kniber de dem sammen */
const EYES = [4.02, 4.9]
const SQUINT = 5.3
/** Guitaren: hænderne svæver over knappen */
const HANDS = 5.58
/** "Buzz først": hænderne løftes og hamrer ned */
const BUZZ = 7.86
const SLAM = 8.33
/** "svar mig så" */
const ANSWER = 9.12
/** "Hvad", "tænker", "jeg", "på?" */
const WORDS = [10.02, 10.62, 11.27, 11.7]
/** Skuddet til sidst */
const SHOT = 11.95
const KICKS = [FIRST, 2.58, 3.22, 5.13, 6.84, 7.69]

const GROUND = 965

interface Look {
  jacket: string
  shade: string
  shirt: string
  trousers: string
  hat: string
  band: string
  skin: string
  hair: string
}
const LEFT: Look = { jacket: '#ff6ec7', shade: '#c93a9a', shirt: '#3de8e0', trousers: '#f6eaff', hat: '#fff4fb', band: CYAN, skin: '#f2a679', hair: '#6b2b14' }
const RIGHT: Look = { jacket: '#22c9d6', shade: '#12869f', shirt: '#ff4fa3', trousers: '#4b2a86', hat: '#4a1c78', band: PINK, skin: '#c97f55', hair: '#1f0d2b' }

const WRESTLERS: Record<'left' | 'right', Fighter> = {
  left: { id: 'duel1', mask: CYAN, trim: '#ffffff', skin: LEFT.skin, trunks: '#ff3fa8' },
  right: { id: 'duel2', mask: PINK, trim: YELLOW, skin: RIGHT.skin, trunks: '#4b2a86' },
}

let masked = false
/** I Body Slam-udgaven foregår duellen i ringen med to maskerede wrestlere. Sang, klip og knap er de samme. */
export const setMasks = (on: boolean) => void (masked = on)
export const maskKey = () => (masked ? 'maske' : '')

/** Hvad tænker jeg på?: to 80'er-cowboys i buzzerduel ved solnedgang, klippet som en western. */
export function drawAftraekker(g: G, t: number, title: string, posters: Poster[] = []) {
  const beat = pulse(t - (FIRST % BEAT), BEAT)
  const shot = hit(t, SHOT, 0.45)
  const slam = Math.max(hit(t, SLAM, 0.45), masked ? 0.8 * hit(t, WORDS[0], 0.45) : 0)
  const kick = Math.max(...KICKS.map((at) => hit(t, at, 0.25)))
  g.save()
  const quake = Math.max(shot, slam, 0.15 * kick)
  g.translate(Math.sin(t * 91) * 22 * quake, Math.cos(t * 77) * 16 * quake)
  if (t < 0.2) eyes(g, SQUINT, 0) // gør nærbillederne klar bag det sorte, så klippet ikke hakker
  if (t < EYES[0] || t >= ANSWER) duel(g, t, beat, shot, posters)
  else if (t < HANDS) eyes(g, t, beat)
  else hands(g, t, beat, kick)
  // Klip som på film: et kort lysglimt mellem billederne
  const cut = Math.max(...[EYES[0], HANDS, ANSWER].map((at) => hit(t, at, 0.15)))
  words(g, t, title, beat, shot)
  if (masked) edition(g, t, beat)
  sparks(g, t - SHOT)
  const light = Math.max(0.75 * shot, 0.85 * slam, 0.35 * cut)
  if (light > 0.01) {
    g.fillStyle = `rgba(255,240,220,${light})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
  // Sorte filmbjælker, til navnet kommer
  const bars = 92 * easeOut(ramp(t, 0.5, 0.8)) * (1 - easeOut(ramp(t, WORDS[0], 0.25)))
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, bars)
  g.fillRect(0, H - bars, W, bars)
  if (t < 0.7) {
    g.fillStyle = `rgba(0,0,0,${1 - clamp((t - 0.05) / 0.65)})`
    g.fillRect(0, 0, W, H)
  }
}

/** Totalbilledet: de to står over for hinanden med knappen imellem sig. */
function duel(g: G, t: number, beat: number, shot: number, posters: Poster[]) {
  const after = t >= ANSWER
  const zoom = after ? mix(1.1, 1, easeOut(ramp(t, ANSWER, 0.9))) : mix(1, 1.16, easeInOut(ramp(t, 0.3, EYES[0] - 0.3)))
  // Lynzoom ind på den ene, over på den anden og ud igen
  const near = easeOut(ramp(t, CLOSE[0], 0.12)) * (1 - easeOut(ramp(t, CLOSE[2], 0.12)))
  const pan = easeInOut(ramp(t, CLOSE[1], 0.14))
  const scale = mix(zoom, 1.8 + 0.12 * ramp(t, CLOSE[0], 1.3), near)
  g.save()
  g.translate(W / 2, mix(640, H / 2, near))
  g.scale(scale, scale)
  g.translate(-mix(W / 2, mix(505, W - 505, pan), near), -mix(640, 590, near))
  if (masked) {
    ringDuel(g, t, beat, after, posters)
    g.restore()
    return
  }
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'duelhimmel', [W + 80, H + 80], 1, paintSky))
  at(g, W / 2, 610, 1 + 0.015 * beat, 0, () => sprite(g, 'sol', 940, 1, paintSun))
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'ørken', [W + 80, H + 80], 1, paintDesert))
  const sway = Math.sin(t * 1.4) * 0.012
  at(g, 20, H + 10, 1.12, 0.02 + sway, () => palm(g))
  at(g, W - 30, H + 10, [-1.08, 1.08], -0.02 - sway, () => palm(g))
  if (after) ring(g, t - SHOT, YELLOW)

  // Vinden og skuddene rusker i plakaterne, og efter braget hænger de skævt.
  const gust = 0.12 * hit(t, WHISTLE, 1.6) + 0.4 * hit(t, ANSWER, 1.4) + 0.25 * hit(t, SHOT, 1.2)
  paintPosters(g, t, posters, gust, easeOut(ramp(t, ANSWER, 0.5)))
  tumbleweed(g, t, WHISTLE, 1.95)
  tumbleweed(g, t, SHOT + 0.5, 4)
  at(g, W / 2, GROUND, 1, 0, () => stand(g, after ? 0.5 * hit(t, SHOT, 0.5) : 0, 0.55 + 0.45 * beat))

  // Braget fra knappen blæser hattene af. De lander igen på "hvad".
  const fly = after ? ramp(t, ANSWER, WORDS[0] - ANSWER) : 0
  const up = 4 * fly * (1 - fly)
  const lean = after ? -0.1 * (1 - easeOut(ramp(t, ANSWER, 1))) : 0
  const bounce = 0.05 * shot
  const jump = 60 * Math.sin(Math.PI * ramp(t, SHOT, 0.4))
  cowboy(g, 318, 1, LEFT, t, up, jump, lean, bounce)
  cowboy(g, W - 318, -1, RIGHT, t + 1.3, up, jump, lean, bounce)
  g.restore()
}

/** Body Slam-udgaven af totalbilledet. Efter braget fra knappen løfter den ene den anden og smækker ham i måtten på "hvad". */
function ringDuel(g: G, t: number, beat: number, after: boolean, posters: Poster[]) {
  arena(g)
  spots(g, t, 0.16 + 0.12 * beat)
  const gust = 0.12 * hit(t, WHISTLE, 1.6) + 0.4 * hit(t, ANSWER, 1.4) + 0.3 * hit(t, WORDS[0], 1.2)
  paintPosters(g, t, posters, gust, easeOut(ramp(t, ANSWER, 0.5)))
  ring(g, t - WORDS[0], YELLOW)
  at(g, W / 2, GROUND - 20, 1, 0, () => stand(g, after ? 0.5 * hit(t, SHOT, 0.5) : 0, 0.55 + 0.45 * beat))
  if (!after) {
    wrestler(g, 318, 1, t)
    wrestler(g, W - 318, -1, t + 1.3)
    return
  }
  const slam = WORDS[0]
  const up = back(ramp(t, ANSWER, 0.35))
  const down = easeIn(ramp(t, slam - 0.16, 0.16))
  const landed = t >= slam
  const bounce = 60 * Math.abs(Math.sin(Math.PI * ramp(t, slam, 0.4))) * (1 - ramp(t, slam, 0.4))
  const tremble = landed ? 0 : 5 * Math.sin(t * 46)
  const jump = 40 * Math.sin(Math.PI * ramp(t, SHOT, 0.4)) + (landed ? 14 * beat : 0)
  const victim = () => {
    at(g, mix(270, 1000, down), mix(GROUND - 690, GROUND - 60 - bounce, down) + tremble, 1, mix(0.9, Math.PI / 2, up), () => fighter(g, WRESTLERS.right, 'stiv'))
    if (landed)
      for (let i = 0; i < 5; i++) {
        const k = t * 3 + (i / 5) * TAU
        star(g, 1530 + Math.cos(k) * 120, GROUND - 190 + Math.sin(k) * 34, 34, i % 2 ? YELLOW : '#ffffff')
      }
  }
  // Mens han bliver holdt oppe, er hænderne foran ham. Bagefter ligger han forrest på måtten.
  if (!landed) victim()
  at(g, 560 - 190 * easeOut(ramp(t, slam, 0.3)), GROUND - jump + tremble * 0.5, 1, 0, () => fighter(g, WRESTLERS.left, landed ? 'jubel' : 'loeft'))
  if (landed) victim()
}

const wrestler = (g: G, x: number, side: 1 | -1, t: number) =>
  at(g, x, GROUND, [side, 1 + 0.008 * Math.sin(t * 2.6)], 0, () => {
    g.fillStyle = '#1a063055'
    g.beginPath()
    g.ellipse(0, 6, 180, 20, 0, 0, TAU)
    g.fill()
    fighter(g, side > 0 ? WRESTLERS.left : WRESTLERS.right, 'klar')
  })

/** Lyskeglerne over ringen. */
function spots(g: G, t: number, strength: number) {
  for (const [i, color] of [PINK, YELLOW, CYAN].entries()) {
    g.globalAlpha = strength
    at(g, [360, W / 2, W - 360][i], -40, 1, 0.07 * Math.sin(t * 1.2 + i * 2), () => sprite(g, `duellys${color}`, [800, 2200], 0.3, (own) => {
      const k = own.createLinearGradient(0, 0, 0, 1060)
      k.addColorStop(0, color)
      k.addColorStop(1, `${color}00`)
      own.fillStyle = k
      own.beginPath()
      own.moveTo(-30, 0)
      own.lineTo(30, 0)
      own.lineTo(320, 1080)
      own.lineTo(-320, 1080)
      own.fill()
    }))
  }
  g.globalAlpha = 1
}

/**
 * Pausen mellem to spørgsmål: de samme to cowboys venter i skumringen med en tænkeboble hver, og knappen gløder.
 * Over den står en lille knap for hvert spørgsmål. Alt tunge er tegnet på forhånd, så billedet er let at vise.
 */
export function drawPause(g: G, t: number, posters: Poster[], done: number, total: number) {
  g.save()
  g.translate(0, -48) // støvlerne skal stå fri af pointbjælken
  if (masked) {
    arena(g)
    g.fillStyle = '#12032f66'
    g.fillRect(0, 0, W, H + 60)
    spots(g, t * 0.5, 0.16)
  } else {
    at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'duelhimmel', [W + 80, H + 80], 1, paintSky))
    at(g, W / 2, 640, 1, 0, () => sprite(g, 'sol', 940, 1, paintSun))
    at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'ørken', [W + 80, H + 80], 1, paintDesert))
    g.fillStyle = '#12032f80'
    g.fillRect(0, 0, W, H + 60)
    const sway = Math.sin(t * 0.8) * 0.01
    at(g, 20, H + 10, 1.12, 0.02 + sway, () => palm(g))
    at(g, W - 30, H + 10, [-1.08, 1.08], -0.02 - sway, () => palm(g))
  }
  paintPosters(g, t * 0.6, posters, 0, 1)
  if (!masked) tumbleweed(g, t % 24, 7, 7)
  // Studielys fra oven på knappen
  at(g, W / 2, 640, 1, 0, () => sprite(g, 'pauselys', [760, 760], 0.5, (own) => {
    const beam = own.createLinearGradient(0, -380, 0, 330)
    beam.addColorStop(0, '#fff3b000')
    beam.addColorStop(1, '#fff3b038')
    own.fillStyle = beam
    own.beginPath()
    own.moveTo(-60, -380)
    own.lineTo(60, -380)
    own.lineTo(300, 340)
    own.quadraticCurveTo(0, 390, -300, 340)
    own.fill()
  }))
  at(g, W / 2, GROUND, 1, 0, () => stand(g, 0, 0.6 + 0.25 * Math.sin(t * 1.6)))
  if (masked) {
    wrestler(g, 318, 1, t * 0.7)
    wrestler(g, W - 318, -1, t * 0.7 + 1.3)
  } else {
    cowboy(g, 318, 1, LEFT, t * 0.7 + 60, 0, 0, 0, 0)
    cowboy(g, W - 318, -1, RIGHT, t * 0.7 + 61.3, 0, 0, 0, 0)
  }
  bubble(g, 468, 284 + 7 * Math.sin(t * 1.1), 1)
  bubble(g, W - 468, 284 + 7 * Math.sin(t * 1.1 + 2), -1)
  g.restore()

  const gap = Math.min(150, 760 / total)
  for (let i = 0; i < total; i++) {
    const state = i < done ? 'klaret' : i === done ? 'nu' : 'venter'
    at(g, W / 2 + (i - (total - 1) / 2) * gap, 292, (gap / 150) * (state === 'nu' ? 1.2 + 0.04 * Math.sin(t * 3) : 0.92), 0, () => sprite(g, `pauseknap${state}`, 190, 1.6, (own) => paintLamp(own, state)))
  }
}

/** Et spørgsmål i rækken: trykket i bund med flueben, lysende eller slukket. */
function paintLamp(g: G, state: 'klaret' | 'nu' | 'venter') {
  if (state === 'venter') g.filter = 'grayscale(1) brightness(.55)'
  at(g, 0, 22, 0.17, 0, () => buzzer(g, state === 'klaret' ? 1 : 0, state === 'nu' ? 1 : 0))
  g.filter = 'none'
  if (state !== 'klaret') return
  g.lineCap = g.lineJoin = 'round'
  for (const [color, w] of [[INK, 26], ['#39ff88', 14]] as const) {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(-26, -4)
    g.lineTo(-6, 18)
    g.lineTo(34, -34)
    g.stroke()
  }
}

/** Tænkeboble med spørgsmålstegn. `side` er retningen ned mod hatten. */
function bubble(g: G, x: number, y: number, side: 1 | -1) {
  at(g, x, y, [0.8 * side, 0.8], 0, () => sprite(g, 'tænkeboble', [320, 330], 1.3, (own) => {
    const blobs = [[0, -40, 74], [-68, -34, 52], [68, -34, 54], [-34, -80, 50], [38, -82, 52], [-34, 8, 48], [36, 8, 50], [-92, 74, 22], [-122, 116, 13]]
    for (const [color, extra] of [[INK, 9], ['#fff6ea', 0]] as const) {
      own.fillStyle = color
      for (const [bx, by, r] of blobs) {
        own.beginPath()
        own.arc(bx, by, r + extra, 0, TAU)
        own.fill()
      }
    }
  }))
  at(g, x, y - 28, 0.8, 0.06 * side, () => {
    g.font = RETRO(118)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = side > 0 ? '#c93a9a' : '#12869f'
    g.fillText('?', 0, 0)
  })
}

function cowboy(g: G, x: number, side: 1 | -1, look: Look, t: number, up: number, jump: number, lean: number, bounce: number) {
  at(g, x, GROUND, [side * (1 + bounce), 1 - bounce + 0.006 * Math.sin(t * 2.6)], lean, () => {
    g.fillStyle = '#1a063066'
    g.beginPath()
    g.ellipse(0, 6, 190, 20, 0, 0, TAU)
    g.fill()
    sprite(g, `cowboy${look.jacket}`, [560, 1240], 1.5, (own) => paintCowboy(own, look))
    at(g, 10 - 30 * up, -580 - 300 * up - jump, 1, 0.5 * up, () => sprite(g, `hat${look.hat}`, [330, 260], 1.5, (own) => paintHat(own, look)))
    // Et glimt i solbrillerne under fløjtet
    const glint = hit(t, side > 0 ? CLOSE[0] + 0.16 : CLOSE[1] + 0.16 + 1.3, 0.45)
    if (glint > 0.03) star(g, 58, -484, 80 * glint, '#ffffff')
  })
}

/** Cowboy med blazer og brede skuldre. Fødderne står i 0,0, og ansigtet vender mod højre. */
function paintCowboy(g: G, l: Look) {
  // Armen længst væk, delvist gemt bag kroppen
  at(g, 164, -196, [-0.94, 0.94], -0.08, () => openHand(g, l.skin))
  limb(g, l.shade, 50, [82, -392, 172, -330, 156, -232])
  // Bukser og støvler
  limb(g, l.trousers, 66, [-28, -240, -72, -130, -92, -44])
  limb(g, l.trousers, 66, [34, -240, 70, -130, 88, -44])
  for (const x of [-92, 88]) {
    shape(g, l.hat, () => {
      g.moveTo(x - 40, -84)
      g.lineTo(x + 38, -84)
      g.lineTo(x + 40, -40)
      g.quadraticCurveTo(x + 92, -30, x + 98, 0)
      g.lineTo(x - 42, 0)
    })
    g.strokeStyle = l.band
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(x - 32, -68)
    g.lineTo(x + 30, -68)
    g.stroke()
    star(g, x - 56, -20, 24, YELLOW)
  }
  // Brystet er drejet mod knappen: trøje og bælte med stort spænde
  shape(g, l.shirt, () => g.rect(-20, -430, 116, 200))
  shape(g, '#5a2410', () => g.rect(-60, -254, 152, 32))
  shape(g, YELLOW, () => g.roundRect(28, -262, 46, 46, 10), 7)
  // Blazer med skulderpuder: den fjerneste side er smal, den nærmeste bred
  shape(g, l.shade, () => {
    g.moveTo(70, -442)
    g.quadraticCurveTo(120, -442, 124, -396)
    g.lineTo(108, -262)
    g.lineTo(126, -172)
    g.lineTo(82, -190)
    g.lineTo(78, -300)
  })
  shape(g, l.jacket, () => {
    g.moveTo(-4, -442)
    g.quadraticCurveTo(-118, -450, -128, -396)
    g.lineTo(-114, -262)
    g.lineTo(-124, -168)
    g.lineTo(2, -178)
    g.lineTo(14, -300)
  })
  shape(g, l.shade, () => {
    g.moveTo(-14, -440)
    g.lineTo(40, -372)
    g.lineTo(14, -292)
    g.lineTo(-30, -376)
  }, 7)
  // Halstørklæde, nakkehår og hoved
  shape(g, l.hair, () => {
    g.moveTo(-6, -540)
    g.quadraticCurveTo(-72, -520, -62, -450)
    g.quadraticCurveTo(-80, -420, -96, -414)
    g.quadraticCurveTo(-40, -396, -4, -430)
  })
  shape(g, l.skin, () => {
    g.moveTo(-34, -530)
    g.lineTo(58, -530)
    g.quadraticCurveTo(66, -494, 82, -478)
    g.lineTo(66, -464)
    g.quadraticCurveTo(70, -424, 40, -410)
    g.quadraticCurveTo(-6, -404, -30, -444)
  })
  shape(g, l.band, () => {
    g.moveTo(-40, -436)
    g.quadraticCurveTo(16, -396, 68, -424)
    g.lineTo(46, -358)
  })
  // Solbriller, skægstubbe og en sur mund
  shape(g, '#0c0218', () => {
    g.moveTo(2, -498)
    g.lineTo(76, -498)
    g.quadraticCurveTo(76, -462, 46, -464)
    g.quadraticCurveTo(16, -464, 12, -484)
    g.lineTo(-34, -490)
  }, 5)
  g.strokeStyle = l.band
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(24, -488)
  g.lineTo(60, -488)
  g.stroke()
  if (l === RIGHT) shape(g, l.hair, () => {
    g.moveTo(26, -452)
    g.quadraticCurveTo(56, -466, 78, -446)
    g.lineTo(74, -424)
    g.quadraticCurveTo(56, -444, 34, -424)
  }, 4)
  else {
    g.strokeStyle = INK
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(42, -436)
    g.lineTo(68, -440)
    g.stroke()
    limb(g, '#ffe9a8', 7, [64, -438, 104, -430], 4) // tandstik
  }
  // Den nærmeste arm hænger foran blazeren, og hånden er klar ved hoften
  at(g, -120, -186, 1, 0.06, () => openHand(g, l.skin))
  limb(g, l.jacket, 58, [-86, -386, -164, -306, -122, -222])
}

/** Hånd, der hænger klar ved hoften. Håndleddet er i 0,0, og tommelen til højre skal vende ind mod kroppen. */
function openHand(g: G, skin: string) {
  const parts: [number, number[]][] = [
    [32, [-4, -34, 0, 4]],
    [40, [0, 6, 2, 24]],
    [17, [-13, 26, -20, 50, -11, 68]],
    [17, [-2, 30, -5, 58, 3, 76]],
    [17, [9, 30, 9, 56, 15, 72]],
    [16, [18, 20, 42, 26, 38, 50]],
  ]
  g.lineCap = g.lineJoin = 'round'
  // Først hele kanten og så hele huden, så fingrene hænger sammen i én hånd
  for (const edge of [14, 0]) {
    g.strokeStyle = edge ? INK : skin
    for (const [width, [x, y, ...rest]] of parts) {
      g.lineWidth = width + edge
      g.beginPath()
      g.moveTo(x, y)
      if (rest.length === 4) g.quadraticCurveTo(rest[0], rest[1], rest[2], rest[3])
      else g.lineTo(rest[0], rest[1])
      g.stroke()
    }
  }
  g.strokeStyle = INK
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(-9, 44)
  g.quadraticCurveTo(-11, 56, -4, 66)
  g.moveTo(3, 44)
  g.quadraticCurveTo(1, 58, 8, 68)
  g.stroke()
}

function paintHat(g: G, l: Look) {
  g.translate(0, 60)
  shape(g, l.hat, () => {
    g.moveTo(-74, -26)
    g.quadraticCurveTo(-72, -122, -44, -136)
    g.quadraticCurveTo(0, -104, 40, -136)
    g.quadraticCurveTo(70, -120, 76, -26)
  })
  shape(g, l.band, () => {
    g.moveTo(-76, -28)
    g.lineTo(-74, -56)
    g.lineTo(75, -56)
    g.lineTo(78, -28)
  }, 6)
  shape(g, l.hat, () => {
    g.moveTo(-150, -62)
    g.quadraticCurveTo(-80, -22, 0, -24)
    g.quadraticCurveTo(80, -22, 150, -62)
    g.quadraticCurveTo(110, 12, 0, 12)
    g.quadraticCurveTo(-110, 12, -150, -62)
  })
}

/** Polstret hjørnestolpe fra ringen. */
function paintPost(g: G) {
  g.fillStyle = '#1a063066'
  g.beginPath()
  g.ellipse(0, 4, 160, 20, 0, 0, TAU)
  g.fill()
  shape(g, '#3a1a66', () => g.rect(-34, -200, 68, 200))
  for (const [i, color] of [PINK, '#ffffff', CYAN].entries()) shape(g, color, () => g.roundRect(-112, -194 + i * 64, 224, 54, 20))
  at(g, 0, -103, 1, 0, () => star(g, 0, 0, 34, PINK))
}

/** Knappen på en gammel tønde. */
function stand(g: G, press: number, light: number) {
  if (masked) sprite(g, 'hjørnestolpe', [420, 560], 1.1, paintPost)
  else sprite(g, 'tønde', [420, 560], 1.1, (own) => {
    own.fillStyle = '#1a063066'
    own.beginPath()
    own.ellipse(0, 4, 170, 20, 0, 0, TAU)
    own.fill()
    shape(own, '#8a3f2a', () => {
      own.moveTo(-112, -196)
      own.quadraticCurveTo(-150, -98, -112, 0)
      own.lineTo(112, 0)
      own.quadraticCurveTo(150, -98, 112, -196)
    })
    own.strokeStyle = '#5a2218'
    own.lineWidth = 5
    for (const x of [-62, -20, 22, 64]) {
      own.beginPath()
      own.moveTo(x, -192)
      own.quadraticCurveTo(x * 1.28, -98, x, -4)
      own.stroke()
    }
    for (const y of [-152, -44]) neon(own, y < -100 ? CYAN : PINK, 11, 1, () => {
      own.moveTo(-130, y)
      own.quadraticCurveTo(0, y + 18, 130, y)
    })
  })
  at(g, 0, -214, 0.44, 0, () => buzzer(g, press, light))
}

/** Den røde knap. `press` 0-1 trykker den i bund, og `light` 0-1 får den til at gløde. */
function buzzer(g: G, press: number, light: number) {
  g.globalAlpha = 0.55 * light
  sprite(g, 'knapglød', 1100, 0.5, (own) => {
    const halo = own.createRadialGradient(0, 0, 40, 0, 0, 550)
    halo.addColorStop(0, '#ff3040')
    halo.addColorStop(1, '#ff304000')
    own.fillStyle = halo
    own.fillRect(-550, -550, 1100, 1100)
  })
  g.globalAlpha = 1
  const base = (color: string, y: number, rx: number, ry: number) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(0, y, rx, ry, 0, 0, TAU)
    g.fill()
  }
  base(INK, 62, 402, 118)
  base('#ffd84a', 50, 388, 108)
  base('#b8791c', 36, 330, 88)
  base(INK, 30, 300, 78)
  const top = -290 + press * 150
  const dome = g.createRadialGradient(-90, top + 70, 20, 0, top + 190, 380)
  dome.addColorStop(0, '#ffb0b4')
  dome.addColorStop(0.28, '#ff2438')
  dome.addColorStop(1, '#8a0018')
  g.beginPath()
  g.moveTo(-262, 20)
  g.bezierCurveTo(-262, top - 40, 262, top - 40, 262, 20)
  g.bezierCurveTo(200, 92, -200, 92, -262, 20)
  g.fillStyle = dome
  g.fill()
  g.strokeStyle = INK
  g.lineWidth = 12
  g.stroke()
  g.fillStyle = '#ffffff99'
  g.beginPath()
  g.ellipse(-105, mix(-108, -36, press), 52, 22, -0.5, 0, TAU)
  g.fill()
}

/** Ørkenen foran Miami: skyline, vej i neon og kaktusser. */
function paintDesert(g: G) {
  g.translate(-W / 2, -H / 2)
  g.fillStyle = '#4a146e'
  for (let i = 0; i < 26; i++) {
    const w = 46 + rnd(i) * 60
    const x = -40 + i * 78
    const mid = Math.abs(x - W / 2) / (W / 2)
    const h = (40 + rnd(i + 50) * 150) * (0.35 + mid * 0.8)
    g.fillStyle = '#4a146e'
    g.fillRect(x, HORIZON - h, w, h)
    g.fillStyle = '#ffd27a'
    for (let k = 0; k < 7; k++) if (rnd(i * 9 + k) > 0.45) g.fillRect(x + 8 + (k % 3) * 15, HORIZON - h + 12 + Math.floor(k / 3) * 22, 6, 9)
  }
  const sand = g.createLinearGradient(0, HORIZON, 0, H)
  sand.addColorStop(0, '#d8437f')
  sand.addColorStop(0.3, '#8a2a86')
  sand.addColorStop(1, '#33104f')
  g.fillStyle = sand
  g.fillRect(-60, HORIZON, W + 120, H)
  neon(g, PINK, 5, 0.8, () => {
    g.moveTo(-60, HORIZON)
    g.lineTo(W + 60, HORIZON)
  })
  g.strokeStyle = '#ff8ad4'
  g.globalAlpha = 0.35
  g.lineWidth = 3
  g.beginPath()
  for (let i = -14; i <= 14; i++) {
    g.moveTo(W / 2 + i * 80, HORIZON)
    g.lineTo(W / 2 + i * 330, H + 40)
  }
  for (let i = 1; i < 9; i++) {
    const y = HORIZON + 330 * (i / 9) ** 1.9
    g.moveTo(-60, y)
    g.lineTo(W + 60, y)
  }
  g.stroke()
  g.globalAlpha = 1
  for (const [x, s] of [[640, 0.62], [1330, 0.78], [1180, 0.36]]) at(g, x, HORIZON + 60 * s, s, 0, () => {
    const cactus = () => {
      g.moveTo(0, 0)
      g.lineTo(0, -230)
      g.moveTo(0, -80)
      g.quadraticCurveTo(-76, -80, -76, -160)
      g.moveTo(0, -110)
      g.quadraticCurveTo(70, -110, 70, -190)
    }
    g.lineCap = 'round'
    g.strokeStyle = '#3dff8f'
    g.lineWidth = 56
    g.beginPath()
    cactus()
    g.stroke()
    g.strokeStyle = '#17305a'
    g.lineWidth = 44
    g.beginPath()
    cactus()
    g.stroke()
  })
}

function tumbleweed(g: G, t: number, from: number, seconds: number) {
  const k = (t - from) / seconds
  if (k < 0 || k > 1) return
  const hop = Math.abs(Math.sin(k * Math.PI * 5)) * 70
  at(g, mix(-120, W + 120, k), GROUND - 70 - hop, 0.8, k * 16, () =>
    sprite(g, 'tumbleweed', 190, 1.1, (own) => {
      own.lineCap = 'round'
      for (const [color, w] of [[INK, 11], ['#e8a25a', 5]] as const) {
        own.strokeStyle = color
        own.lineWidth = w
        own.beginPath()
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4
          own.moveTo(Math.cos(a) * 72, Math.sin(a) * 72)
          own.bezierCurveTo(Math.cos(a + 1) * 90, Math.sin(a + 1) * 90, Math.cos(a + 2.4) * 60, Math.sin(a + 2.4) * 60, Math.cos(a + 3.3) * 50, Math.sin(a + 3.3) * 50)
        }
        own.stroke()
      }
    }),
  )
}

/** Ultranært på øjnene, først den ene og så den anden, som i en rigtig western. */
function eyes(g: G, t: number, beat: number) {
  g.fillStyle = INK
  g.fillRect(-100, -100, W + 200, H + 200)
  const squint = easeOut(ramp(t, SQUINT, 0.16))
  ;[LEFT, RIGHT].forEach((look, i) => {
    const k = easeOut(ramp(t, EYES[i], 0.16))
    if (k <= 0) return
    const side = i ? -1 : 1
    const drift = (t - EYES[i]) * 26
    g.save()
    g.beginPath()
    // Skrå kant mellem de to billeder
    g.moveTo(-100, i ? 580 : -100)
    g.lineTo(W + 100, i ? 480 : -100)
    g.lineTo(W + 100, i ? H + 100 : 466)
    g.lineTo(-100, i ? H + 100 : 566)
    g.clip()
    at(g, W / 2 + side * (-W * 1.1 * (1 - k) + drift), i ? 815 : 285, [side * 1.06, 1.06], 0, () => gaze(g, look, squint, beat, t))
    g.restore()
  })
  if (t > EYES[1]) neon(g, YELLOW, 9, 1, () => {
    g.moveTo(-60, 571)
    g.lineTo(W + 60, 471)
  })
}

function gaze(g: G, l: Look, squint: number, beat: number, t: number) {
  sprite(g, `blik${maskKey()}${l.jacket}`, [W + 200, 640], 1, (own) => {
    const skin = own.createLinearGradient(-900, 0, 900, 0)
    skin.addColorStop(0, l.jacket)
    skin.addColorStop(0.28, l.skin)
    skin.addColorStop(0.8, l.skin)
    skin.addColorStop(1, '#ff8a3d')
    own.fillStyle = skin
    own.fillRect(-W, -400, 2 * W, 800)
    if (masked) {
      // Stof i maskens farve med huller til øjnene og flammer udad
      own.fillStyle = l.band
      own.fillRect(-W, -400, 2 * W, 800)
      for (const s of [-1, 1]) {
        shape(own, l === LEFT ? '#ffffff' : YELLOW, () => {
          own.moveTo(s * 130, 60)
          own.quadraticCurveTo(s * 220, -130, s * 480, -120)
          own.lineTo(s * 860, -190)
          own.lineTo(s * 760, -40)
          own.lineTo(s * 980, 40)
          own.lineTo(s * 740, 90)
          own.lineTo(s * 860, 240)
          own.quadraticCurveTo(s * 300, 260, s * 130, 60)
        }, 16)
        shape(own, l.skin, () => own.ellipse(s * 390, 60, 236, 112, 0, 0, TAU), 14)
      }
      return
    }
    // Rynker og næseryg
    own.strokeStyle = `${INK}99`
    own.lineCap = 'round'
    own.lineWidth = 9
    own.beginPath()
    for (const s of [-1, 1]) {
      for (const [dy, len] of [[-24, 90], [20, 120], [62, 90]]) {
        own.moveTo(s * 640, 40 + dy)
        own.lineTo(s * (640 + len), 40 + dy * 1.9)
      }
      own.moveTo(s * 560, 170)
      own.quadraticCurveTo(s * 400, 226, s * 220, 176)
      own.moveTo(s * 74, 30)
      own.quadraticCurveTo(s * 50, 150, s * 108, 300)
    }
    own.moveTo(-26, -70)
    own.lineTo(-18, 10)
    own.moveTo(26, -70)
    own.lineTo(18, 10)
    own.stroke()
  })
  for (const s of [-1, 1]) at(g, s * 390, 60, [s, 1], 0, () => {
    const open = mix(82, 34, squint)
    const eye = () => {
      g.moveTo(-200, 14)
      g.quadraticCurveTo(-20, -open * 1.25, 200, -8)
      g.quadraticCurveTo(20, open * 1.15, -200, 14)
    }
    g.save()
    g.beginPath()
    eye()
    g.fillStyle = '#fff6ea'
    g.fill()
    g.clip()
    const look = s * 24 // begge øjne kigger mod modstanderen
    g.fillStyle = l.band
    g.beginPath()
    g.arc(look, 0, 74, 0, TAU)
    g.fill()
    g.fillStyle = '#0c0218'
    g.beginPath()
    g.arc(look, 0, 38, 0, TAU)
    g.fill()
    // Den røde knap spejler sig i øjet
    g.fillStyle = `rgba(255,48,64,${0.55 + 0.45 * beat})`
    g.beginPath()
    g.arc(look, 8, 17, Math.PI, TAU)
    g.fill()
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(look - s * 26, -24, 11, 0, TAU)
    g.fill()
    g.restore()
    g.strokeStyle = INK
    g.lineWidth = 17
    g.lineJoin = 'round'
    g.beginPath()
    eye()
    g.stroke()
    if (masked) return // brynene er under masken
    // Vredt bryn
    g.lineCap = 'round'
    g.strokeStyle = l.hair
    g.lineWidth = 58
    g.beginPath()
    g.moveTo(-236, -84 + 44 * squint)
    g.quadraticCurveTo(0, -168 + 40 * squint, 230, -150 + 30 * squint)
    g.stroke()
  })
  // En sveddråbe løber ned ad tindingen
  const y = -120 + ((t * 150) % 420)
  g.fillStyle = '#c9f4ff'
  g.strokeStyle = INK
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(-745, y - 44)
  g.quadraticCurveTo(-712, y + 6, -745, y + 14)
  g.quadraticCurveTo(-778, y + 6, -745, y - 44)
  g.fill()
  g.stroke()
  if (masked) return
  // Hatteskyggen
  g.fillStyle = l.hat
  g.strokeStyle = INK
  g.lineWidth = 14
  g.beginPath()
  g.moveTo(-1200, -420)
  g.lineTo(-1200, -120)
  g.quadraticCurveTo(0, -270, 1200, -120)
  g.lineTo(1200, -420)
  g.closePath()
  g.fill()
  g.stroke()
}

/** Nært på knappen: to hænder dirrer over den og hamrer ned på "først". */
function hands(g: G, t: number, beat: number, kick: number) {
  const hot = ramp(t, HANDS, SLAM - HANDS)
  const pressed = t >= SLAM
  if (masked) arena(g)
  else at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'duelhimmel', [W + 80, H + 80], 1, paintSky))
  // Fartstriber ind mod knappen
  g.fillStyle = pressed ? '#fff3b0' : '#ffffff'
  g.globalAlpha = pressed ? 0.55 : 0.08 + 0.16 * hot + 0.08 * beat
  g.beginPath()
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU + (pressed ? t * 0.8 : Math.floor(t * 12) * 0.37)
    const w = 0.02 + 0.05 * rnd(i)
    g.moveTo(W / 2 + Math.cos(a) * 330, 700 + Math.sin(a) * 330)
    g.lineTo(W / 2 + Math.cos(a - w) * 1500, 700 + Math.sin(a - w) * 1500)
    g.lineTo(W / 2 + Math.cos(a + w) * 1500, 700 + Math.sin(a + w) * 1500)
    g.closePath()
  }
  g.fill()
  g.globalAlpha = 1
  const zoom = mix(0.94, 1.14, easeIn(hot)) + 0.03 * kick
  g.save()
  g.translate(W / 2, 760)
  g.scale(zoom, zoom)
  if (pressed) at(g, 0, -40, back(ramp(t, SLAM, 0.18)) * (1 + 0.03 * Math.sin(t * 60)), 0.1, () => burst(g))
  at(g, 0, 130, 1.25, 0, () => buzzer(g, pressed ? 1 - 0.25 * ramp(t, SLAM + 0.3, 0.4) : 0, pressed ? 1.6 : 0.5 + 0.5 * beat))
  const raise = easeOut(ramp(t, BUZZ, 0.24))
  const drop = easeIn(ramp(t, BUZZ + 0.27, SLAM - BUZZ - 0.27))
  const y = mix(mix(-330 + 46 * easeInOut(hot), -520, raise), -92, drop)
  for (const [look, side] of [[RIGHT, -1], [LEFT, 1]] as const) {
    const shake = pressed ? 0 : (2 + 7 * hot) * Math.sin(t * 47 + side)
    at(g, side * (-150 - 90 * (1 - drop)) + shake, y + (side < 0 ? -34 : 0) + 8 * Math.sin(t * 5 + side), [side, 1], drop * 0.12 - raise * 0.18, () => hand(g, look, t, pressed ? 0 : 0.4 + hot))
  }
  g.restore()
  ring(g, t - SLAM, YELLOW)
}

/** Hånd fra siden med håndryggen opad. Fingrene peger mod højre og krummer nedad. */
function hand(g: G, l: Look, t: number, nerves: number) {
  // Bar overarm med håndledsbånd i maskens farve, ellers blazer og manchet
  limb(g, masked ? l.skin : l.jacket, 190, [-1100, -230, -330, -62], 12)
  limb(g, masked ? l.band : l.shirt, 168, [-262, -48, -238, -42], 12)
  const finger = (x: number, y: number, len: number, i: number) => {
    const twitch = nerves * 16 * Math.sin(t * (17 + i * 5) + i * 2)
    limb(g, l.skin, 46, [x, y, x + len, y - 22 + twitch * 0.4, x + len * 1.12, y + 92 + twitch], 10)
  }
  finger(16, -44, 84, 0) // lillefingeren er længst væk, og pegefingeren sidder ved tommelen
  limb(g, l.skin, 132, [-160, -22, 0, 4], 12)
  finger(30, -14, 122, 1)
  finger(26, 16, 138, 2)
  finger(2, 44, 122, 3)
  // Tommelfinger
  limb(g, l.skin, 48, [-126, 32, -92, 112, 6, 122], 10)
  // Håndryggen dækker fingrenes kanter
  g.strokeStyle = l.skin
  g.lineWidth = 104
  g.beginPath()
  g.moveTo(-158, -22)
  g.lineTo(-6, 2)
  g.stroke()
}

function burst(g: G) {
  for (const [r, color] of [[760, '#ff3d7f'], [640, YELLOW], [500, '#ffffff']] as const) {
    g.fillStyle = color
    g.beginPath()
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU
      const d = r * (i % 2 ? 0.66 : 0.86 + 0.28 * rnd(i))
      g.lineTo(Math.cos(a) * d * 1.25, Math.sin(a) * d * 0.8)
    }
    g.fill()
  }
}

/** Navnet fordelt på to linjer, så de bliver nogenlunde lige lange. */
function lines(title: string) {
  const list = title.toUpperCase().split(' ').filter(Boolean)
  let cut = list.length
  let best = Infinity
  for (let i = 1; i < list.length; i++) {
    const width = Math.max(list.slice(0, i).join(' ').length, list.slice(i).join(' ').length)
    if (width < best || (width === best && i > cut)) [best, cut] = [width, i]
  }
  return [list.slice(0, cut), list.slice(cut)].filter((l) => l.length)
}

/** Ordene smækkes op ét for ét, når de bliver råbt. */
function words(g: G, t: number, title: string, beat: number, shot: number) {
  if (!document.fonts.check(RETRO(100))) return
  let n = 0
  lines(title).forEach((line, row) => {
    const full = widthOf(g, line.join(' '))
    const size = Math.round(Math.min(row ? 186 : 172, 1500 / full))
    let left = -full / 2
    for (const word of line) {
      const x = (left + widthOf(g, word) / 2) * size
      left += widthOf(g, `${word} `)
      const from = WORDS[Math.min(n++, WORDS.length - 1)]
      const image = sign(word, size, row ? PINK : CYAN) // gøres klar allerede i starten, så billedet ikke hakker
      if (t < from) continue
      const k = ramp(t, from, 0.14)
      const bounce = 0.012 * beat + 0.08 * shot
      at(g, W / 2 + x * (1 + bounce), row ? 372 : 156, mix(2.3, 1, easeOut(k)) + bounce, 0.05 * Math.sin((t - from) * 22) * hit(t, from, 0.6), () => g.drawImage(image, -W / 2, -size))
    }
  })
}

/** Det sidste skud: BODY SLAM EDITION under navnet. */
function edition(g: G, t: number, beat: number) {
  if (!document.fonts.check(RETRO(100))) return
  const image = sign('BODY SLAM EDITION', 96, YELLOW)
  if (t < SHOT) return
  at(g, W / 2, 540, mix(2.4, 1, easeOut(ramp(t, SHOT, 0.16))) + 0.012 * beat, 0, () => g.drawImage(image, -W / 2, -96))
}
