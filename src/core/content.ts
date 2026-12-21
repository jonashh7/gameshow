import { z } from 'zod'

/**
 * Quizindhold. Ligger i tabeller som KUN hosten kan læse.
 * Skærmen ser aldrig disse objekter direkte, kun det hosten publicerer som LiveContent.
 */

export const MEDIA_KINDS = ['image', 'video', 'audio', 'youtube'] as const
export type MediaKind = (typeof MEDIA_KINDS)[number]

export const mediaSchema = z.object({
  kind: z.enum(MEDIA_KINDS),
  url: z.string().min(1),
  /** YouTube: start/slut i sekunder. */
  start: z.number().int().min(0).optional(),
  end: z.number().int().min(0).optional(),
  /** Video/YouTube: skjul billedet indtil svaret afsløres (musikquiz). */
  audioOnly: z.boolean().optional(),
})
export type Media = z.infer<typeof mediaSchema>

export const zoomSchema = z.object({
  /** Startforstørrelse, f.eks. 6 = 6x zoomet ind. */
  start: z.number().min(1.2).max(20),
  /** Fokuspunkt i procent af billedet. */
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
})
export type Zoom = z.infer<typeof zoomSchema>

export const ROUND_KINDS = ['sequence', 'timer', 'board'] as const
export type RoundKind = (typeof ROUND_KINDS)[number]
export const ROUND_KIND_LABEL: Record<RoundKind, string> = {
  sequence: 'Spørgsmål med trin',
  timer: 'Fysisk runde med timer',
  board: 'Kategoriboard',
}

export const roundSchema = z.object({
  id: z.string(),
  sort: z.number().int(),
  kind: z.enum(ROUND_KINDS),
  title: z.string(),
  subtitle: z.string().default(''),
  enabled: z.boolean().default(true),
  defaultPoints: z.number().int().default(1),
  powerupsAllowed: z.boolean().default(true),
  /** Rundetype-specifik opsætning, f.eks. timerSeconds. */
  config: z.record(z.string(), z.unknown()).default({}),
})
export type Round = z.infer<typeof roundSchema>

export const questionSchema = z.object({
  id: z.string(),
  roundId: z.string(),
  sort: z.number().int(),
  prompt: z.string().default(''),
  media: mediaSchema.nullable().default(null),
  /** Ledetråde, der afsløres én ad gangen. */
  clues: z.array(z.string()).default([]),
  /** Zoom ud-billede: billedet starter zoomet ind og zoomer ud trin for trin. */
  zoom: zoomSchema.nullable().default(null),
  answer: z.string().default(''),
  notes: z.string().default(''),
  /** null = rundens standardpoint. */
  points: z.number().int().nullable().default(null),
})
export type Question = z.infer<typeof questionSchema>

export const contentSchema = z.object({
  rounds: z.array(roundSchema),
  questions: z.array(questionSchema),
})
export type Content = z.infer<typeof contentSchema>

/** Antal trin mellem "vis spørgsmål" og "afslør svar". */
export const ZOOM_STEPS_WITHOUT_CLUES = 3
export function revealSteps(q: Question): number {
  if (q.clues.length > 0) return q.clues.length
  return q.zoom ? ZOOM_STEPS_WITHOUT_CLUES : 0
}

export function zoomAt(q: Question, step: number, answered: boolean): number {
  if (!q.zoom || answered) return 1
  const total = revealSteps(q) + 1
  return q.zoom.start - ((q.zoom.start - 1) * step) / total
}

// ---------- Det skærmen får (offentligt) ----------

export type LiveQuestion = {
  kind: 'question'
  roundId: string
  questionId: string
  roundTitle: string
  number: number
  total: number
  prompt: string
  media: Media | null
  mediaPlaying: boolean
  /** Ændres for at starte mediet forfra. */
  mediaNonce: number
  /** Kun de ledetråde, der er afsløret. */
  clues: string[]
  zoom: { scale: number; x: number; y: number } | null
  /** null indtil hosten trykker "Afslør svar". */
  answer: string | null
  points: number
  /** Antal afslørede trin (til hostens visning). */
  step: number
}

export type LiveRoundIntro = {
  kind: 'round-intro'
  roundId: string
  number: number
  title: string
  subtitle: string
}

export type LiveContent = LiveQuestion | LiveRoundIntro

export function pointsFor(q: Question, r: Round): number {
  return q.points ?? r.defaultPoints
}

/** Bygger den offentlige version af et spørgsmål på et givent trin. Svaret med kun hvis answered. */
export function publishQuestion(
  q: Question,
  r: Round,
  opts: { number: number; total: number; step: number; answered: boolean; mediaPlaying?: boolean; mediaNonce?: number },
): LiveQuestion {
  const step = Math.min(Math.max(0, opts.step), revealSteps(q))
  return {
    kind: 'question',
    roundId: r.id,
    questionId: q.id,
    roundTitle: r.title,
    number: opts.number,
    total: opts.total,
    prompt: q.prompt,
    media: q.media,
    mediaPlaying: opts.mediaPlaying ?? false,
    mediaNonce: opts.mediaNonce ?? 0,
    clues: q.clues.slice(0, step),
    zoom: q.zoom ? { scale: zoomAt(q, step, opts.answered), x: q.zoom.x, y: q.zoom.y } : null,
    answer: opts.answered ? q.answer : null,
    points: pointsFor(q, r),
    step,
  }
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  if (m) return m[1]
  return /^[\w-]{11}$/.test(url) ? url : null
}

export function guessMediaKind(url: string, mime?: string): MediaKind {
  const s = (mime ?? url).toLowerCase()
  if (/youtu\.?be/.test(url)) return 'youtube'
  if (s.startsWith('video') || /\.(mp4|webm|mov|m4v)(\?|$)/.test(s)) return 'video'
  if (s.startsWith('audio') || /\.(mp3|wav|ogg|m4a|aac)(\?|$)/.test(s)) return 'audio'
  return 'image'
}
