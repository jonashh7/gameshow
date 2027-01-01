import type { SupabaseClient } from '@supabase/supabase-js'
import type { LiveContent, PhoneAnswer } from '../content'
import type { LiveState, Mutation, ScoreEvent, Snapshot, Team } from '../types'
import { DEFAULT_END_TEXT, initialLive } from '../types'
import { check, checkInsert } from './errors'
import { initialWheel, type Powerups, type WheelState } from '../wheel'

/** Supabase er "sandheden" i baggrunden: gemmer alt og synker til telefon/iPad. */

type TeamRow = { id: string; show_id: string; name: string; color: string; photo_url: string | null; sort: number; powerups: Partial<Powerups> }
type EventRow = {
  id: string
  show_id: string
  team_id: string
  delta: number
  reason: string
  undo_of: string | null
  created_at: string
}
type LiveRow = {
  show_id: string
  is_live: boolean
  scene: LiveState['scene']
  resume_scene: LiveState['scene'] | null
  default_points: number
  content: LiveContent | null
  intro_started_at: number | null
  signup_open: boolean
  /** Forbryderfotoet og champagnens starttid ligger sammen med hjulet, så databasen ikke skal have nye kolonner lige før showet. */
  wheel: (WheelState & Partial<Pick<LiveState, 'suspect' | 'corksAt'>>) | null
  winner_at: number | null
  music_off: boolean
  music_volume: number
  progress: number
  version: number
}

const teamFromRow = (r: TeamRow): Team => ({ id: r.id, name: r.name, color: r.color, photoUrl: r.photo_url, sort: r.sort, powerups: r.powerups })
const teamToRow = (showId: string, t: Team): TeamRow => ({
  id: t.id,
  show_id: showId,
  name: t.name,
  color: t.color,
  photo_url: t.photoUrl,
  sort: t.sort,
  powerups: t.powerups ?? {},
})
const eventFromRow = (r: EventRow): ScoreEvent => ({
  id: r.id,
  teamId: r.team_id,
  delta: r.delta,
  reason: r.reason,
  undoOf: r.undo_of,
  createdAt: r.created_at,
})
const liveFromRow = (r: LiveRow): LiveState => {
  const { suspect = null, corksAt = null, ...wheel } = { ...initialWheel(), ...r.wheel }
  return {
    isLive: r.is_live,
    scene: r.scene,
    resumeScene: r.resume_scene,
    defaultPoints: r.default_points,
    content: r.content,
    introStartedAt: r.intro_started_at === null ? null : Number(r.intro_started_at),
    signupOpen: r.signup_open,
    wheel,
    suspect,
    corksAt,
    winnerAt: r.winner_at === null ? null : Number(r.winner_at),
    musicOff: r.music_off,
    musicVolume: r.music_volume ?? 50,
    progress: r.progress ?? -1,
    version: r.version,
  }
}
const liveToRow = (showId: string, l: LiveState): LiveRow => ({
  show_id: showId,
  is_live: l.isLive,
  scene: l.scene,
  resume_scene: l.resumeScene,
  default_points: l.defaultPoints,
  content: l.content,
  intro_started_at: l.introStartedAt,
  signup_open: l.signupOpen,
  wheel: { ...l.wheel, suspect: l.suspect, corksAt: l.corksAt },
  winner_at: l.winnerAt,
  music_off: l.musicOff,
  music_volume: l.musicVolume,
  progress: l.progress,
  version: l.version,
})

/** Returnerer null, hvis showet ikke findes endnu. */
export async function fetchSnapshot(db: SupabaseClient, showId: string): Promise<Snapshot | null> {
  const [show, teams, events, live] = await Promise.all([
    db.from('shows').select('*').eq('id', showId).maybeSingle(),
    db.from('teams').select('*').eq('show_id', showId).order('sort'),
    db.from('score_events').select('*').eq('show_id', showId).order('created_at').order('id'),
    db.from('live_state').select('*').eq('show_id', showId).maybeSingle(),
  ])
  const showRow = check(show) as { id: string; name: string; subtitle?: string; end_text?: string; locked?: boolean } | null
  if (!showRow) return null
  const liveRow = check(live) as LiveRow | null
  return {
    showId,
    title: showRow.name,
    subtitle: showRow.subtitle ?? '',
    endText: showRow.end_text ?? DEFAULT_END_TEXT,
    locked: showRow.locked ?? false,
    teams: (check(teams) as TeamRow[]).map(teamFromRow),
    events: (check(events) as EventRow[]).map(eventFromRow),
    live: liveRow ? liveFromRow(liveRow) : initialLive(),
  }
}

export async function createShow(db: SupabaseClient, showId: string, name: string, subtitle: string) {
  check(await db.from('shows').insert({ id: showId, name, subtitle }))
  check(await db.from('live_state').insert(liveToRow(showId, initialLive())))
}

/** En gæst opretter et hold uden login. Databasen tjekker navn, farve, plads og om der er åbent. */
export async function joinTeam(db: SupabaseClient, showId: string, t: Team) {
  const { error } = await db.rpc('join_team', { p_show_id: showId, p_id: t.id, p_name: t.name, p_color: t.color, p_photo: t.photoUrl })
  // P0001 = vores egne beskeder fra funktionen. Alt andet er typisk nettet.
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'Det gik ikke igennem. Tjek nettet, og prøv igen.')
}

/** Skriver én ændring til databasen. `now` er den nyeste tilstand, for ændringen kan have ventet på nettet. */
export async function applyRemote(db: SupabaseClient, m: Mutation, now: Snapshot) {
  const showId = now.showId
  switch (m.type) {
    case 'team.add':
      checkInsert(await db.from('teams').insert(teamToRow(showId, m.team)))
      return
    case 'team.update': {
      const t = now.teams.find((x) => x.id === m.id)
      if (t) check(await db.from('teams').update(teamToRow(showId, t)).eq('id', m.id))
      return
    }
    case 'team.remove':
      check(await db.from('teams').delete().eq('id', m.id))
      return
    case 'score.add': {
      const e = m.event
      checkInsert(
        await db.from('score_events').insert({
          id: e.id,
          show_id: showId,
          team_id: e.teamId,
          delta: e.delta,
          reason: e.reason,
          undo_of: e.undoOf,
          created_at: e.createdAt,
        }),
      )
      return
    }
    case 'show.restart':
      check(await db.from('score_events').delete().eq('show_id', showId))
      check(m.keepTeams ? await db.from('teams').update({ powerups: {} }).eq('show_id', showId) : await db.from('teams').delete().eq('show_id', showId))
      check(await db.from('live_state').upsert(liveToRow(showId, now.live)))
      return
    case 'score.reset':
      check(await db.from('score_events').delete().eq('show_id', showId))
      return
    case 'show.rename':
      check(await db.from('shows').update({ name: m.title, subtitle: m.subtitle, end_text: m.endText }).eq('id', showId))
      return
    case 'live.set':
      check(await db.from('live_state').upsert(liveToRow(showId, now.live)))
      return
  }
}

export type LiveTable = 'teams' | 'score_events' | 'live_state'

/**
 * Henter kun de tabeller, der er ændret. Holdbillederne ligger i 'teams' og fylder langt det meste,
 * så de skal ikke hentes, hver gang der gives point eller skiftes billede på skærmen.
 */
export async function fetchChanged(db: SupabaseClient, showId: string, tables: ReadonlySet<LiveTable>): Promise<Partial<Snapshot>> {
  const [teams, events, live] = await Promise.all([
    tables.has('teams') ? db.from('teams').select('*').eq('show_id', showId).order('sort') : null,
    tables.has('score_events') ? db.from('score_events').select('*').eq('show_id', showId).order('created_at').order('id') : null,
    tables.has('live_state') ? db.from('live_state').select('*').eq('show_id', showId).maybeSingle() : null,
  ])
  const liveRow = live && (check(live) as LiveRow | null)
  return {
    ...(teams && { teams: (check(teams) as TeamRow[]).map(teamFromRow) }),
    ...(events && { events: (check(events) as EventRow[]).map(eventFromRow) }),
    ...(liveRow && { live: liveFromRow(liveRow) }),
  }
}

/** Kalder onChange (debounced) med de tabeller, der er ændret i databasen. 'all' efter en genforbindelse. */
export function subscribeRemote(db: SupabaseClient, showId: string, onChange: (changed: ReadonlySet<LiveTable> | 'all') => void, onStatus: (ok: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let dirty = new Set<LiveTable>()
  let all = false
  const bump = (table?: LiveTable) => {
    if (table) dirty.add(table)
    else all = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      const changed = all ? 'all' : dirty
      dirty = new Set()
      all = false
      onChange(changed)
    }, 120)
  }
  const ch = db.channel(`show:${showId}`)
  for (const table of ['teams', 'score_events', 'live_state'] as const) {
    // DELETE kan ikke filtreres på show_id i Supabase Realtime, så vi lytter ufiltreret og henter igen.
    ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => bump(table))
  }
  ch.subscribe((status) => {
    onStatus(status === 'SUBSCRIBED')
    if (status === 'SUBSCRIBED') bump() // hent igen efter genforbindelse
  })
  return () => {
    clearTimeout(timer)
    void db.removeChannel(ch)
  }
}

/** Det spørgsmål, telefonerne kan svare på lige nu. */
export type PhoneQuestion = { id: string; kind: PhoneAnswer }

/** Så ofte spørger telefonen selv, hvis live-opdateringerne ikke når frem. */
const PHONE_POLL_MS = 10_000

/** Svarskiltet følger showet. Der hentes kun et par ord, aldrig point, billeder eller svar. */
export function followPhoneQuestion(db: SupabaseClient, showId: string, onQuestion: (q: PhoneQuestion) => void) {
  let latest = 0
  const load = async () => {
    const mine = ++latest
    const { data } = await db.from('live_state').select('questionId:content->>questionId, roundId:content->>roundId, kind:content->>phoneAnswer').eq('show_id', showId).maybeSingle()
    const now = data as { questionId: string | null; roundId: string | null; kind: string | null } | null
    const id = now?.questionId ?? now?.roundId // gættelynen før en runde er ikke et rigtigt spørgsmål
    // Et ældre svar må ikke lande oven på et nyere. Uden net bliver telefonen bare stående.
    if (mine === latest && id && (now?.kind === 'yesno' || now?.kind === 'text')) onQuestion({ id, kind: now.kind })
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible') void load()
  }
  const ch = db
    .channel(`svar:${showId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'live_state', filter: `show_id=eq.${showId}` }, () => void load())
    .subscribe()
  const poll = setInterval(onVisible, PHONE_POLL_MS)
  document.addEventListener('visibilitychange', onVisible)
  void load()
  return () => {
    latest = Infinity
    clearInterval(poll)
    document.removeEventListener('visibilitychange', onVisible)
    void db.removeChannel(ch)
  }
}
