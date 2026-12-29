import { at, clamp, CYAN, easeOut, H, mix, PINK, PURPLE, ramp, RETRO, rnd, sprite, TAU, W, YELLOW, type G } from './roundIntros/draw'

/**
 * Samme verden som showets intro (public/intro/index.html): stribet sol, lyserødt gitter, palmer, lasere og pærer.
 * Tegningerne er de samme, så stillingen og neonræset ligner introen. Tunge figurer tegnes én gang og genbruges.
 */

const HORIZON = 655

/** Stjerner, sol og gitter. `run` er, hvor langt gitteret er kørt, og `sun` hvor højt solen står (0-1). */
export function synth(g: G, t: number, run: number, sun = 1) {
  at(g, W / 2, H / 2, 1, 0, () =>
    sprite(g, 'intro-himmel', [W, H], 1, (q) => {
      const sky = q.createLinearGradient(0, -H / 2, 0, H / 2)
      for (const [stop, color] of [[0, '#0b0221'], [0.6, '#4a0a5e'], [0.61, '#0a0118'], [1, '#1c0530']] as const) sky.addColorStop(stop, color)
      q.fillStyle = sky
      q.fillRect(-W / 2, -H / 2, W, H)
    }),
  )
  g.fillStyle = '#fff'
  for (let i = 0; i < 80; i++) {
    g.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 1.6 + i))
    g.fillRect(rnd(i) * W, rnd(i + 99) * 560, 3, 3)
  }
  g.globalAlpha = 1
  g.save()
  g.beginPath()
  g.rect(0, 0, W, HORIZON)
  g.clip()
  at(g, W / 2, 540 + (1 - sun) * 500, 1, 0, () =>
    sprite(g, 'intro-sol', 900, 1, (q) => {
      const fill = q.createLinearGradient(0, -300, 0, 300)
      fill.addColorStop(0, YELLOW)
      fill.addColorStop(1, PINK)
      q.shadowColor = PINK
      q.shadowBlur = 90
      q.fillStyle = fill
      q.beginPath()
      q.arc(0, 0, 300, 0, TAU)
      q.fill()
      q.shadowBlur = 0
      q.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 8; i++) q.fillRect(-450, 30 + i * 34, 900, 5 + i * 3)
    }),
  )
  g.restore()
  g.save()
  g.beginPath()
  g.rect(0, HORIZON, W, H)
  g.clip()
  g.strokeStyle = PINK
  g.lineWidth = 3
  g.globalAlpha = 0.75
  g.beginPath()
  for (let i = -22; i <= 22; i++) {
    g.moveTo(W / 2 + i * 42, HORIZON)
    g.lineTo(W / 2 + i * 330, H)
  }
  for (let i = 0; i < 14; i++) {
    const y = HORIZON + 425 * (((i + run * 2) % 14) / 14) ** 2.6
    g.moveTo(0, y)
    g.lineTo(W, y)
  }
  g.stroke()
  g.restore()
}

/** Palmer på begge sider af vejen. */
export function palms(g: G, run: number) {
  const n = 7
  for (let i = 0; i < n; i++) {
    const z = ((i + run) % n) / n
    const k = z ** 2.4
    g.globalAlpha = Math.min(1, z * 6)
    for (const side of [-1, 1]) at(g, W / 2 + side * mix(150, 1500, k), 663 + 425 * k, [-side * mix(0.12, 2.1, k), mix(0.12, 2.1, k)], 0, () => palm(g))
  }
  g.globalAlpha = 1
}
/** Roden står i 0,0. */
function palm(g: G) {
  g.translate(70, -360)
  sprite(g, 'intro-palme', [540, 780], 1.5, (q) => {
    q.translate(-70, 360)
    q.strokeStyle = q.fillStyle = '#07010f'
    q.lineCap = 'round'
    q.lineWidth = 26
    q.beginPath()
    q.moveTo(0, 0)
    q.quadraticCurveTo(10, -260, 70, -470)
    q.stroke()
    for (const a of [-2.9, -2.4, -1.9, -1.2, -0.7, -0.2, 0.3, 2.9])
      at(q, 70, -470, 1, a, () => {
        q.beginPath()
        q.moveTo(0, 0)
        q.quadraticCurveTo(120, -70, 240, 40)
        q.quadraticCurveTo(120, -10, 0, 18)
        q.fill()
      })
  })
}

export function lasers(g: G, t: number, strength: number) {
  g.save()
  g.globalCompositeOperation = 'lighter'
  ;[0.06, 0.28, 0.72, 0.94].forEach((x, i) =>
    at(g, W * x, H + 20, 1, Math.sin(t * 2.3 + i * 1.9) * 0.55, () => {
      const beam = g.createLinearGradient(0, 0, 0, -1500)
      beam.addColorStop(0, i % 2 ? CYAN : PINK)
      beam.addColorStop(1, 'transparent')
      g.fillStyle = beam
      g.globalAlpha = strength
      g.fillRect(-7, -1500, 14, 1500)
      g.globalAlpha = strength / 4
      g.fillRect(-24, -1500, 48, 1500)
    }),
  )
  g.restore()
}

/** Et stykke fyrværkeri. `k` er, hvor langt det er nået (0-1). */
export function burst(g: G, x: number, y: number, k: number, n: number, size: number, seed: number) {
  if (k <= 0 || k >= 1) return
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.lineWidth = 5
  g.lineCap = 'round'
  g.globalAlpha = (1 - k) ** 1.2
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(seed + i) * 0.2
    const far = size * easeOut(k) * (0.55 + 0.45 * rnd(seed * 3 + i))
    const near = far * (0.72 + 0.25 * k)
    g.strokeStyle = [PINK, CYAN, YELLOW, PURPLE][i % 4]
    g.beginPath()
    g.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near + k * k * 120)
    g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + k * k * 120)
    g.stroke()
  }
  g.restore()
}

/** Konfettikanoner fra begge sider. */
export function confetti(g: G, t: number, from: number, n: number) {
  const q = t - from
  if (q < 0 || q > 4) return
  for (let i = 0; i < n; i++) {
    const left = i % 2 === 0
    const x = (left ? -20 : W + 20) + (left ? 1 : -1) * (300 + rnd(i) * 1100) * (1 - Math.exp(-2.2 * q))
    const y = H * 0.85 - (700 + rnd(i + 9) * 800) * (1 - Math.exp(-2.4 * q)) + 230 * q * q * (0.6 + rnd(i + 4))
    at(g, x, y, [1, Math.abs(Math.cos(q * 7 + i)) + 0.15], q * (3 + rnd(i) * 6) + i, () => {
      g.fillStyle = [PINK, CYAN, YELLOW, '#fff', PURPLE][i % 5]
      g.fillRect(-13, -8, 26, 16)
    })
  }
}

/** Fartstriber ud fra midten. */
export function speedLines(g: G, t: number, strength: number) {
  g.save()
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 46 * strength; i++) {
    const a = rnd(i) * TAU
    const d = (rnd(i + 3) + t * 2.4) % 1
    g.strokeStyle = i % 2 ? CYAN : PINK
    g.globalAlpha = d * 0.8
    g.lineWidth = 3 + d * 5
    g.beginPath()
    g.moveTo(W / 2 + Math.cos(a) * (200 + d * 900), 560 + Math.sin(a) * (200 + d * 900))
    g.lineTo(W / 2 + Math.cos(a) * (260 + d * 1150), 560 + Math.sin(a) * (260 + d * 1150))
    g.stroke()
  }
  g.restore()
}

/** Et hvidt blink på slaget. */
export function flash(g: G, t: number, from: number, seconds = 0.35) {
  if (t < from || t > from + seconds) return
  g.globalAlpha = 0.9 * (1 - ramp(t, from, seconds))
  g.fillStyle = '#fff'
  g.fillRect(0, 0, W, H)
  g.globalAlpha = 1
}

export function vignette(g: G) {
  g.globalAlpha = 1
  at(g, W / 2, H / 2, 1, 0, () =>
    sprite(g, 'intro-kant', [W, H], 0.25, (q) => {
      const shade = q.createRadialGradient(0, 0, 480, 0, 0, 1160)
      shade.addColorStop(0, 'transparent')
      shade.addColorStop(1, 'rgba(0,0,0,.65)')
      q.fillStyle = shade
      q.fillRect(-W / 2, -H / 2, W, H)
    }),
  )
}

/** Introens speedometer. `k` er 0-1 og ender på 2026 km/t. */
export function speedometer(g: G, x: number, y: number, k: number) {
  at(g, x, y, 1, 0, () => {
    const full = clamp(k)
    g.lineWidth = 26
    g.strokeStyle = 'rgba(255,255,255,.25)'
    g.beginPath()
    g.arc(0, 0, 120, 2.4, 7.02)
    g.stroke()
    g.strokeStyle = full > 0.8 ? '#ff2438' : CYAN
    g.beginPath()
    g.arc(0, 0, 120, 2.4, 2.4 + 4.62 * full)
    g.stroke()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#fff'
    g.font = RETRO(52)
    ;[...String(Math.round(2026 * full)).padStart(4, '0')].forEach((digit, i) => g.fillText(digit, (i - 1.5) * 44, 4))
    g.fillStyle = PINK
    g.font = RETRO(24)
    g.fillText('KM/T', 0, 64)
  })
}
