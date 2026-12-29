import type { LiveRoundIntro } from './content'
import news from './news.json'
import type { LiveState } from './types'
import { isVar } from './varCheck'

/** Længden (sek.) på de ting, der selv har lyd. Baggrundsmusikken kommer ind, når de er færdige. */
export const INTRO_SECONDS = 24
export const WINNER_SECONDS = 24.5
/** Lykkehjulets overraskelse på spillepladen: først et roligt øjeblik, så sangen. Derefter åbner hjulet. */
export const WHEEL_LEAD_SECONDS = 1.6
const WHEEL_SONG_SECONDS = 18.4
export const WHEEL_INTRO_SECONDS = WHEEL_LEAD_SECONDS + WHEEL_SONG_SECONDS
/** Hjulet for den bedste buzzerlyd: hele den samme sang, næsten uden ventetid først. */
export const PRIZE_LEAD_SECONDS = 0.6
export const PRIZE_INTRO_SECONDS = PRIZE_LEAD_SECONDS + WHEEL_SONG_SECONDS
/** Runder med jingle og tegnet intro. Navnet er både nøglen i config.introVideo og lydfilen i public/audio/runder/. */
export const JINGLE_INTROS = ['var-det', 'fri-kategori', 'kort-sagt', 'aftraekker'] as const
export type JingleIntro = (typeof JINGLE_INTROS)[number]
export const isJingleIntro = (video?: string): video is JingleIntro => JINGLE_INTROS.some((j) => j === video)
export const VIDEO_SECONDS: Record<string, number> & Record<JingleIntro, number> = { finale: 42.5, mixtape: 15, 'var-det': 8.3, 'fri-kategori': 13, 'kort-sagt': 9.4, aftraekker: 13.7 }
/** Breaking news: sætningerne og deres tider i lyden. Skrives af scripts/make-news.py, så længden følger oplæserens stemme. */
export const NEWS = news
/** Så længe får rundens intro lov at spille, før breaking news bryder ind. */
export const NEWS_AT = 13.8
/** Så længe varer indslaget om hvert hold, når oplæseren er færdig. Værten læser selv overskriften højt. */
export const REPORT_SECONDS = 6
/** Neonræset, før stillingen kommer frem. Passer med scripts/make-team-sounds.py. */
export const RACE_SECONDS = 13
/** Så længe er der lyd på, mens efterlyst-plakaterne bliver hamret op. */
export const WANTED_SECONDS = 5
/** Hele rundeintroens længde, med breaking news og indslagene om holdene, hvis de er med. */
export const introSeconds = (c: LiveRoundIntro) => (c.news ? NEWS_AT + NEWS.seconds + (c.newsTeams ?? 0) * REPORT_SECONDS : c.video ? (VIDEO_SECONDS[c.video] ?? 0) : 0)

/**
 * Hvor højt baggrundsmusikken skal spille lige nu (0 = stille, 1 = normal; hostens skyder ganges på bagefter), og hvornår det skal vurderes igen (ms),
 * fordi en sang eller video slutter. Ren funktion, så den kan testes.
 */
export function musicLevel(live: LiveState, now: number): { level: number; recheckAt: number | null } {
  const level = (l: number) => ({ level: l, recheckAt: null })
  const after = (startedAt: number | null | undefined, seconds: number) => {
    const end = (startedAt ?? 0) + seconds * 1000
    return now < end ? { level: 0, recheckAt: end } : level(1)
  }

  if (live.musicOff) return level(0)
  if (!live.isLive) return level(1) // venteskærmen, mens gæsterne kommer
  if (live.scene === 'black') return level(0)
  if (isVar(live.scene)) return level(0) // har sin egen musik
  if (live.scene === 'intro') return after(live.introStartedAt, INTRO_SECONDS)
  if (live.scene === 'winner') return after(live.winnerAt, WINNER_SECONDS)
  if (live.scene === 'scoreboard' && live.raceAt) return after(live.raceAt, RACE_SECONDS)
  if (live.scene === 'wheel') return level(0.5)
  if (live.scene === 'content' && live.content) {
    const c = live.content
    // Finalesangen kører selv videre i loop, til hosten går videre (finaleLoop.ts).
    if (c.kind === 'round-intro' && c.video === 'finale') return level(0)
    if (c.kind === 'round-intro' && c.video) return after(c.startedAt, introSeconds(c))
    if (c.kind === 'wanted') return after(c.startedAt, WANTED_SECONDS)
    if (c.kind === 'wheel-intro') return after(c.startedAt, PRIZE_INTRO_SECONDS)
    // Spørgsmål med lyd eller video: helt stille, også mellem afspilningerne.
    if (c.kind === 'question' && c.task && c.turn) return level(0) // holdets egen lyd skal kunne høres
    if (c.kind === 'question' && c.media && c.media.kind !== 'image') return level(0)
    // Sangen til Lykkehjulet spiller på selve spillepladen.
    if (c.kind === 'map' && c.startedAt && c.surprise && c.at === c.surprise.place) return after(c.startedAt, WHEEL_INTRO_SECONDS)
    if (c.kind === 'timer') return level(0.4)
    // Hosten læser op.
    if (c.kind === 'question' && c.readAloud) return level(0.35)
  }
  return level(1)
}
