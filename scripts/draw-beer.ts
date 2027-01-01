import { at, type G, H, TAU, W, YELLOW } from '../src/features/screen/roundIntros/draw'
import { INK, limb, shape, star } from '../src/features/screen/roundIntros/toon'
import { paintMask } from '../src/features/screen/roundIntros/wrestling'

/** Billedet til hovedkampen: en opdigtet, maskeret wrestler oppe på tilskuerrækkerne vælter en kande fadøl. Tegnes i browseren og gemmes som public/buzzer/09.jpg. */
export function drawBeer(g: G) {
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#1c0838')
  bg.addColorStop(1, '#5a1d80')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  // Ringen nede bagved
  g.fillStyle = '#e9dcff'
  g.beginPath()
  g.moveTo(60, 330)
  g.lineTo(560, 330)
  g.lineTo(640, 420)
  g.lineTo(0, 420)
  g.fill()
  ;['#ff3fa8', '#ffffff', '#16c7d8'].forEach((c, i) => {
    g.strokeStyle = c
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(60, 210 + i * 36)
    g.lineTo(560, 210 + i * 36)
    g.stroke()
  })
  for (const x of [60, 560]) shape(g, '#3a1a66', () => g.rect(x - 9, 190, 18, 145), 6)
  // Stolerækkerne
  for (let i = 0; i < 9; i++) shape(g, '#b3261e', () => g.roundRect(20 + i * 220, 560, 190, 260, 30), 10)
  wrestler(g)
  friend(g, 250, 900, '#2f8f5b', '#c9a227', '#f2b48c', -1)
  friend(g, 1310, 900, '#2b62c9', '#3b2415', '#e0a07c', 1)
  friend(g, 1690, 930, '#e06b1f', '#1f1a17', '#c98560', -1)
  table(g)
}

function wrestler(g: G) {
  at(g, 800, 1010, 1.55, 0.1, () => {
    limb(g, '#d99068', 66, [62, -392, 170, -440, 250, -540])
    shape(g, '#d99068', () => g.arc(252, -548, 40, 0, TAU))
    for (const [x, k] of [[46, 150], [-46, -120]]) limb(g, '#d99068', 78, [x, -210, k, -130, k * 0.9, -20])
    shape(g, '#d99068', () => {
      g.moveTo(-98, -436)
      g.quadraticCurveTo(0, -466, 100, -436)
      g.quadraticCurveTo(126, -350, 76, -226)
      g.lineTo(-76, -226)
      g.quadraticCurveTo(-126, -350, -98, -436)
    })
    g.strokeStyle = `${INK}aa`
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(-60, -350)
    g.quadraticCurveTo(-22, -324, 6, -348)
    g.quadraticCurveTo(44, -324, 76, -352)
    g.stroke()
    shape(g, '#0e9f6e', () => {
      g.moveTo(-82, -256)
      g.lineTo(82, -256)
      g.lineTo(92, -180)
      g.lineTo(-92, -180)
    })
    shape(g, YELLOW, () => g.rect(-84, -270, 168, 26), 7)
    star(g, 0, -214, 28, YELLOW)
    limb(g, '#d99068', 60, [0, -448, 4, -470])
    at(g, 8, -524, 1.06, -0.06, () => paintMask(g, { mask: '#0e9f6e', trim: YELLOW, skin: '#d99068' }))
    // Armen, der fejer kanden ned
    limb(g, '#d99068', 66, [-66, -392, -150, -310, -196, -206])
    shape(g, '#d99068', () => g.arc(-200, -196, 40, 0, TAU))
  })
}

function friend(g: G, x: number, y: number, shirt: string, hair: string, skin: string, dir: number) {
  at(g, x, y, [dir * 1.15, 1.15], 0, () => {
    for (const s of [-1, 1]) {
      limb(g, shirt, 58, [s * 96, -190, s * 176, -170, s * 172, -290])
      shape(g, skin, () => g.arc(s * 172, -312, 32, 0, TAU))
      for (const a of [-0.6, -0.2, 0.2, 0.6]) limb(g, skin, 15, [s * 172 + Math.sin(a) * 28, -316 - Math.cos(a) * 24, s * 172 + Math.sin(a) * 58, -316 - Math.cos(a) * 54], 7)
    }
    shape(g, shirt, () => {
      g.moveTo(-122, 160)
      g.quadraticCurveTo(-140, -210, -56, -232)
      g.lineTo(56, -232)
      g.quadraticCurveTo(140, -210, 122, 160)
    })
    limb(g, skin, 54, [0, -226, 0, -260])
    shape(g, hair, () => g.ellipse(0, -372, 100, 104, 0, 0, TAU))
    shape(g, skin, () => g.ellipse(0, -344, 84, 102, 0, 0, TAU))
    shape(g, hair, () => {
      g.moveTo(-88, -366)
      g.quadraticCurveTo(-70, -468, 20, -462)
      g.quadraticCurveTo(98, -446, 88, -366)
      g.quadraticCurveTo(50, -416, -20, -410)
      g.quadraticCurveTo(-66, -404, -88, -366)
    })
    for (const s of [-1, 1]) {
      shape(g, '#ffffff', () => g.ellipse(s * 34, -356, 24, 28, 0, 0, TAU), 7)
      g.fillStyle = INK
      g.beginPath()
      g.arc(s * 34 + 6, -350, 9, 0, TAU)
      g.fill()
      limb(g, hair, 10, [s * 16, -404, s * 54, -412], 0)
    }
    shape(g, '#6b1020', () => g.ellipse(0, -288, 26, 34, 0, 0, TAU), 7)
  })
}

function table(g: G) {
  shape(g, '#8a4b20', () => g.roundRect(-30, 930, W + 60, 200, 20), 12)
  g.fillStyle = '#b06a35'
  g.fillRect(0, 942, W, 22)
  // Øllet skyller hen over bordet
  shape(g, '#ffb81f', () => {
    g.moveTo(40, 985)
    g.quadraticCurveTo(110, 926, 230, 952)
    g.quadraticCurveTo(320, 922, 410, 940)
    g.quadraticCurveTo(560, 930, 640, 972)
    g.quadraticCurveTo(700, 1020, 560, 1026)
    g.quadraticCurveTo(480, 1080, 400, 1030)
    g.quadraticCurveTo(200, 1060, 40, 985)
  }, 10)
  // Kanden er ved at vælte, og øllet sprøjter ud
  shape(g, '#ffb81f', () => {
    g.moveTo(400, 700)
    g.quadraticCurveTo(250, 640, 190, 740)
    g.quadraticCurveTo(120, 780, 130, 880)
    g.quadraticCurveTo(190, 830, 220, 950)
    g.quadraticCurveTo(290, 850, 330, 930)
    g.quadraticCurveTo(360, 860, 410, 850)
  }, 10)
  at(g, 500, 800, 1.25, -1.1, () => {
    limb(g, '#dff4ff', 20, [78, -60, 142, -50, 138, 48, 76, 52])
    shape(g, '#ffc933', () => {
      g.moveTo(-84, -110)
      g.lineTo(84, -110)
      g.lineTo(72, 120)
      g.lineTo(-72, 120)
    }, 11)
    shape(g, '#fff8e6', () => {
      g.moveTo(-96, -92)
      g.bezierCurveTo(-130, -150, -60, -180, -40, -146)
      g.bezierCurveTo(-10, -190, 50, -180, 50, -142)
      g.bezierCurveTo(110, -160, 120, -96, 92, -88)
      g.quadraticCurveTo(0, -60, -96, -92)
    }, 10)
    g.strokeStyle = '#ffffffcc'
    g.lineWidth = 12
    g.beginPath()
    g.moveTo(-50, -40)
    g.lineTo(-44, 84)
    g.stroke()
  })
  for (const [x, y, r] of [[110, 690, 20], [180, 620, 14], [290, 590, 22], [60, 800, 15], [380, 600, 13], [80, 610, 10]]) shape(g, '#ffb81f', () => g.arc(x, y, r, 0, TAU), 7)
  // Plastikkrus, der stadig står
  for (const x of [1130, 1500]) {
    shape(g, '#ffc933', () => {
      g.moveTo(x - 46, 840)
      g.lineTo(x + 46, 840)
      g.lineTo(x + 36, 970)
      g.lineTo(x - 36, 970)
    }, 9)
    shape(g, '#fff8e6', () => g.roundRect(x - 54, 812, 108, 40, 20), 9)
  }
}
