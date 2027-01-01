import type { SupabaseClient } from '@supabase/supabase-js'
import { isWrestling } from './belt'
import { scoresByTeam, standings } from './scores'
import type { Snapshot } from './types'
import { check } from './sync/errors'

/** Alle quizzerne på siden: hvilken der er aktiv, lås, kopi og gemte resultater. */

/** Den første quiz. Bruges, hvis siden aldrig har fået svar på, hvilken der er aktiv. */
export const DEFAULT_SHOW = 'nytaar-2026'

export type ShowInfo = { id: string; title: string; subtitle: string; locked: boolean }

export type ResultTeam = { name: string; color: string; photo: string | null; score: number; rank: number }
export type NewResult = {
  show_id: string
  title: string
  started_at: string
  teams: ResultTeam[]
  /** Hvert point, der blev givet, så aftenen kan følges bagefter. */
  history: { at: string; team: string; delta: number; reason: string; undo: boolean }[]
}
export type SavedResult = NewResult & { id: string }

export async function fetchShows(db: SupabaseClient, ownerId: string): Promise<ShowInfo[]> {
  const rows = check(await db.from('shows').select('id, name, subtitle, locked').eq('owner_id', ownerId).order('created_at', { ascending: false }))
  return (rows ?? []).map((r) => ({ id: r.id, title: r.name, subtitle: r.subtitle, locked: r.locked }))
}

/** En kopi kan hedde det samme som den quiz, den er lavet af, så udgaven og låsen står forrest, hvor de ikke klippes af på en telefon. */
export function showLabel(s: ShowInfo): string {
  return [isWrestling(s.id) && 'BODYSLAM EDITION', s.locked && 'Låst', s.title].filter(Boolean).join(' · ')
}

export async function setLocked(db: SupabaseClient, showId: string, locked: boolean) {
  check(await db.from('shows').update({ locked }).eq('id', showId))
}

// ---------- Den aktive quiz ----------

const ACTIVE_KEY = 'gameshow:aktiv-quiz'

function rememberedShow(): string {
  try {
    return localStorage.getItem(ACTIVE_KEY) ?? DEFAULT_SHOW
  } catch {
    return DEFAULT_SHOW
  }
}

/** null, hvis databasen ikke svarer. */
export async function readActiveShow(db: SupabaseClient): Promise<string | null> {
  try {
    const row = check(await db.from('site').select('active_show').maybeSingle())
    if (!row) return null
    try {
      localStorage.setItem(ACTIVE_KEY, row.active_show)
    } catch {
      /* uden lager spørges der bare igen næste gang */
    }
    return row.active_show
  } catch {
    return null
  }
}

/** Uden net bruges den, der var aktiv, sidst siden blev åbnet på denne enhed. */
export async function fetchActiveShow(db: SupabaseClient | null): Promise<string> {
  return (db && (await readActiveShow(db))) ?? rememberedShow()
}

export async function setActiveShow(db: SupabaseClient, showId: string) {
  // Med select kan vi se, om rækken faktisk blev rettet. RLS giver ikke en fejl, hvis den ikke gjorde.
  const rows = check(await db.from('site').update({ active_show: showId }).eq('id', true).select('active_show'))
  if (!rows?.length) throw new Error('Den aktive quiz kunne ikke skiftes.')
}

// ---------- Kopi ----------

/** Navnet, som det står i adressen: små bogstaver, tal og bindestreger. */
export function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')
}

/** Kopierer runder og spørgsmål til en ny quiz. Svaret er [gammelt, nyt] id for hvert spørgsmål. */
export async function copyShow(db: SupabaseClient, from: string, to: string, name: string): Promise<[string, string][]> {
  const { data, error } = await db.rpc('copy_show', { p_from: from, p_to: to, p_name: name })
  if (error) throw new Error(error.code === '23505' ? 'Der er allerede en quiz med det navn.' : error.message)
  return (data as { old_id: string; new_id: string }[]).map((r) => [r.old_id, r.new_id])
}

// ---------- Resultater ----------

/** Stillingen lige nu, klar til at gemme. null, hvis der ikke er givet point endnu. */
export function resultOf(s: Snapshot): NewResult | null {
  if (s.events.length === 0 || scoresByTeam(s.teams, s.events).size === 0) return null
  const at = (iso: string) => new Date(iso).getTime()
  const events = [...s.events].sort((a, b) => at(a.createdAt) - at(b.createdAt))
  const names = new Map(s.teams.map((t) => [t.id, t.name]))
  return {
    show_id: s.showId,
    title: s.title,
    started_at: new Date(at(events[0].createdAt)).toISOString(),
    teams: standings(s.teams, s.events).map(({ team, score, rank }) => ({ name: team.name, color: team.color, photo: team.photoUrl, score, rank })),
    history: events.map((e) => ({ at: e.createdAt, team: names.get(e.teamId) ?? '', delta: e.delta, reason: e.reason, undo: e.undoOf !== null })),
  }
}

/** Gemmes den samme aften igen, erstattes resultatet. */
export async function saveResult(db: SupabaseClient, r: NewResult) {
  check(await db.from('results').upsert({ ...r, saved_at: new Date().toISOString() }, { onConflict: 'show_id,started_at' }))
}

export async function fetchResults(db: SupabaseClient, showId?: string): Promise<SavedResult[]> {
  const all = db.from('results').select('id, show_id, title, started_at, teams, history').order('started_at', { ascending: false })
  return check(await (showId ? all.eq('show_id', showId) : all)) as SavedResult[]
}

export async function deleteResult(db: SupabaseClient, id: string) {
  check(await db.from('results').delete().eq('id', id))
}
