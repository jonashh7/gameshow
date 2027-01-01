import type { JingleIntro } from '../../../core/music'
import { drawAftraekker } from './aftraekker'
import { drawBaelte } from './baelte'
import type { G } from './draw'
import { drawFriKategori } from './friKategori'
import { drawKortSagt } from './kortSagt'
import type { Poster } from './posters'
import { drawVarDet } from './varDet'

/** Tegner introens billede til tiden `t` i jinglen. Rundens navn er den eneste tekst. */
export const DRAW: Record<JingleIntro, (g: G, t: number, title: string, posters?: Poster[]) => void> = {
  'var-det': drawVarDet,
  'fri-kategori': drawFriKategori,
  'kort-sagt': drawKortSagt,
  aftraekker: drawAftraekker,
  baelte: drawBaelte,
}

export const jingleSrc = (name: JingleIntro) => `${import.meta.env.BASE_URL}audio/runder/${name}.mp3`
