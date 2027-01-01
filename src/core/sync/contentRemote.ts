import type { SupabaseClient } from '@supabase/supabase-js'
import type { Content, Question, Round } from '../content'
import { check } from './errors'

type RoundRow = {
  id: string
  show_id: string
  sort: number
  kind: Round['kind']
  title: string
  subtitle: string
  enabled: boolean
  default_points: number
  powerups_allowed: boolean
  config: Record<string, unknown>
}
type QuestionRow = {
  id: string
  show_id: string
  round_id: string
  sort: number
  category: string
  prompt: string
  media: Question['media']
  clues: string[]
  zoom: Question['zoom']
  answer: string
  notes: string
  points: number | null
  phone_answer: boolean
}

const roundFromRow = (r: RoundRow): Round => ({
  id: r.id,
  sort: r.sort,
  kind: r.kind,
  title: r.title,
  subtitle: r.subtitle,
  enabled: r.enabled,
  defaultPoints: r.default_points,
  powerupsAllowed: r.powerups_allowed,
  config: r.config ?? {},
})
const roundToRow = (showId: string, r: Round): RoundRow => ({
  id: r.id,
  show_id: showId,
  sort: r.sort,
  kind: r.kind,
  title: r.title,
  subtitle: r.subtitle,
  enabled: r.enabled,
  default_points: r.defaultPoints,
  powerups_allowed: r.powerupsAllowed,
  config: r.config,
})
const questionFromRow = (q: QuestionRow): Question => ({
  id: q.id,
  roundId: q.round_id,
  sort: q.sort,
  category: q.category ?? '',
  prompt: q.prompt,
  media: q.media,
  clues: q.clues ?? [],
  zoom: q.zoom,
  answer: q.answer,
  notes: q.notes,
  points: q.points,
  phoneAnswer: q.phone_answer ?? false,
})
const questionToRow = (showId: string, q: Question): QuestionRow => ({
  id: q.id,
  show_id: showId,
  round_id: q.roundId,
  sort: q.sort,
  category: q.category,
  prompt: q.prompt,
  media: q.media,
  clues: q.clues,
  zoom: q.zoom,
  answer: q.answer,
  notes: q.notes,
  points: q.points,
  phone_answer: q.phoneAnswer ?? false,
})

export async function fetchContent(db: SupabaseClient, showId: string): Promise<Content & { locked: boolean }> {
  const [rounds, questions, show] = await Promise.all([
    db.from('rounds').select('*').eq('show_id', showId).order('sort'),
    db.from('questions').select('*').eq('show_id', showId).order('sort'),
    db.from('shows').select('locked').eq('id', showId).maybeSingle(),
  ])
  return {
    rounds: (check(rounds) as RoundRow[]).map(roundFromRow),
    questions: (check(questions) as QuestionRow[]).map(questionFromRow),
    locked: check(show)?.locked ?? false,
  }
}

export async function upsertRounds(db: SupabaseClient, showId: string, rounds: Round[]) {
  if (rounds.length) check(await db.from('rounds').upsert(rounds.map((r) => roundToRow(showId, r))))
}
export async function upsertQuestions(db: SupabaseClient, showId: string, qs: Question[]) {
  if (qs.length) check(await db.from('questions').upsert(qs.map((q) => questionToRow(showId, q))))
}
export async function deleteRound(db: SupabaseClient, id: string) {
  check(await db.from('rounds').delete().eq('id', id))
}
export async function deleteQuestion(db: SupabaseClient, id: string) {
  check(await db.from('questions').delete().eq('id', id))
}
export async function replaceContent(db: SupabaseClient, showId: string, c: Content) {
  check(await db.from('rounds').delete().eq('show_id', showId)) // spørgsmål slettes via cascade
  await upsertRounds(db, showId, c.rounds)
  await upsertQuestions(db, showId, c.questions)
}

/** Uploader en fil til 'media'-bucketen og returnerer den offentlige URL. */
export async function uploadMedia(db: SupabaseClient, showId: string, file: File): Promise<string> {
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'bin'
  const path = `${showId}/${crypto.randomUUID()}.${ext}`
  const { error } = await db.storage.from('media').upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw new Error(error.message)
  return db.storage.from('media').getPublicUrl(path).data.publicUrl
}
