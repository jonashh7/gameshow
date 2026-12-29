import { at, type G, rnd, W } from './draw'

/** Små "WANTED"-plakater med holdenes billeder på pæle i ørkenen bag cowboyerne. De er pynt i baggrunden, så billedet og ét ord er det hele. */

export type Poster = HTMLCanvasElement
/** Holdets billede, farve og navn. Uden billede vises det første bogstav. */
export type Face = [photo: string | null, color: string, name: string]

const PW = 150
const PH = 194
/** Plakaten er tegnet så mange gange større, så den er skarp, når kameraet zoomer. */
const SHARP = 2.6
const WESTERN = "40px Rye, Rockwell, serif"

export const makePosters = async (faces: Face[]): Promise<Poster[]> => {
  if (faces.length === 0) return []
  await document.fonts.load(WESTERN, 'WANTED').catch(() => {})
  return Promise.all(faces.map(async (face) => paintPoster(face, await load(face[0]))))
}

const load = (src: string | null) =>
  new Promise<HTMLImageElement | null>((done) => {
    if (!src) return done(null)
    const img = new Image()
    img.onload = () => done(img)
    img.onerror = () => done(null)
    img.src = src
  })

function paintPoster([, color, name]: Face, img: HTMLImageElement | null): Poster {
  const c = document.createElement('canvas')
  c.width = PW * SHARP
  c.height = PH * SHARP
  const g = c.getContext('2d')!
  g.scale(SHARP, SHARP)
  // Gammelt papir med flossede kanter
  g.beginPath()
  for (let i = 0; i <= 10; i++) g.lineTo((i / 10) * PW, 3 * rnd(i))
  for (let i = 1; i <= 12; i++) g.lineTo(PW - 3 * rnd(i + 20), (i / 12) * PH)
  for (let i = 1; i <= 10; i++) g.lineTo(PW * (1 - i / 10), PH - 4 * rnd(i + 40))
  g.closePath()
  g.clip()
  const paper = g.createRadialGradient(PW / 2, PH / 2, 20, PW / 2, PH / 2, 125)
  paper.addColorStop(0, '#f7dda6')
  paper.addColorStop(1, '#c98a4e')
  g.fillStyle = paper
  g.fillRect(0, 0, PW, PH)
  g.fillStyle = '#3b1420'
  g.font = WESTERN
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const wide = g.measureText('WANTED').width
  at(g, PW / 2, 34, 126 / wide, 0, () => g.fillText('WANTED', 0, 0))
  const s = 118
  const x = (PW - s) / 2
  g.fillRect(x - 4, 56, s + 8, s + 8)
  if (img) {
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, x, 60, s, s)
  } else {
    g.fillStyle = color
    g.fillRect(x, 60, s, s)
    g.fillStyle = '#3b1420'
    g.font = '900 74px Orbitron, sans-serif'
    g.fillText(name.trim().charAt(0).toUpperCase() || '?', PW / 2, 124)
  }
  // Skæret fra solnedgangen får plakaten til at høre til i baggrunden
  g.fillStyle = '#8a2a8640'
  g.fillRect(0, 0, PW, PH)
  return c
}

/** Pladserne på den ene side af knappen: midten af plakaten, og hvor stor den er. Den anden side er spejlvendt. */
const SLOTS: [x: number, y: number, scale: number][][] = [
  [],
  [[752, 640, 1]],
  [[772, 660, 0.84], [618, 640, 0.84]],
  [[784, 710, 0.68], [784, 566, 0.68], [646, 640, 0.68]],
  [[784, 710, 0.68], [784, 566, 0.68], [654, 700, 0.68], [654, 556, 0.68]],
]

/** `gust` er, hvor meget vinden rusker, og `loose` (0-1), hvor skævt plakaterne hænger. */
export function paintPosters(g: G, t: number, posters: Poster[], gust: number, loose: number) {
  const count = [Math.ceil(posters.length / 2), Math.floor(posters.length / 2)]
  const place = (i: number) => {
    const slots = SLOTS[Math.min(count[i % 2], 4)]
    const [x, y, scale] = slots[Math.min(i >> 1, slots.length - 1)]
    return { x: i % 2 ? W - x : x, y, scale }
  }
  // Pælene først, så ingen af dem går hen over en plakat
  posters.forEach((_, i) => {
    const { x, y, scale } = place(i)
    const top = y - (PH / 2) * scale - 16
    g.fillStyle = '#2b0d2e'
    g.fillRect(x - 11, top, 22, 868 - top)
    g.fillStyle = '#6b2f3a'
    g.fillRect(x - 7, top + 4, 10, 860 - top)
  })
  posters.forEach((poster, i) => {
    const { x, y, scale } = place(i)
    const hang = loose * [0.13, -0.09, -0.16, 0.1][i % 4]
    const swing = 0.018 * Math.sin(t * 1.7 + i * 2) + gust * Math.sin(t * 13 + i)
    at(g, x, y - (PH / 2) * scale + 8, scale, hang + swing, () => {
      g.drawImage(poster, -PW / 2, -8, PW, PH)
      g.fillStyle = '#1a0630'
      g.beginPath()
      g.arc(0, 2, 5, 0, 7)
      g.fill()
    })
  })
}
