import { JINGLE_INTROS, VIDEO_SECONDS, type JingleIntro } from '../../../core/music'
import { H, RETRO, W, type G } from './draw'
import { maskKey } from './aftraekker'
import { DRAW } from './index'
import { paintBurst, paintCoins } from '../particlePaint'

/** Rundernes navne, som de er nu. Er et navn ændret, gøres det nye klar, lige før introen begynder. */
const TITLES: Record<JingleIntro, string> = { 'var-det': 'Var det 2026?', 'fri-kategori': 'Fri kategori', 'kort-sagt': 'Kort sagt', aftraekker: 'Hvad tænker jeg på?', baelte: 'Hvad tænker jeg på?' }
const STEP = 0.2

const made = new Map<string, Promise<void>>()
let hurry = false
const pause = () => new Promise<void>((done) => (hurry || !window.requestIdleCallback ? void setTimeout(done) : void requestIdleCallback(() => done(), { timeout: 300 })))

/**
 * Tegner introen igennem én gang, hvor ingen ser det. Figurer og skilte gemmes, første gang de tegnes,
 * og det er tungt. Er det gjort på forhånd, hakker introen ikke, når de dukker op.
 */
async function draw(name: JingleIntro, title: string) {
  await document.fonts.load(RETRO(100)).catch(() => {})
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  if (!g) return
  for (let t = 0; t < VIDEO_SECONDS[name]; t += STEP) {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    DRAW[name](g, t, title)
    await pause()
  }
  canvas.width = canvas.height = 0
}

/** Kaldes, når introen skal vises nu. Er den allerede gjort klar, er der intet at vente på. */
export function prepareIntro(name: JingleIntro, title: string) {
  hurry = true
  return prepare(name, title).finally(() => (hurry = false))
}

function prepare(name: JingleIntro, title: string) {
  const key = `${name}|${title}|${maskKey()}`
  let job = made.get(key)
  if (!job) made.set(key, (job = draw(name, title).catch(() => {}))) // går det galt, tegnes figurerne bare undervejs
  return job
}

/** Gør alle rundernes introer klar i ro og mag, når skærmen åbnes. */
export async function prepareIntros() {
  const g = document.createElement('canvas').getContext('2d')
  if (g) for (const paint of [paintBurst, (q: G, t: number) => paintCoins(q, t, { x: 0, y: 0 })]) {
    await pause()
    paint(g, 0.5)
  }
  for (const name of JINGLE_INTROS) await prepare(name, TITLES[name])
}
