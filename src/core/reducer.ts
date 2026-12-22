import { initialWheel } from './wheel'
import { initialLive, type Mutation, type Snapshot } from './types'

/** Ren funktion: anvender en ændring på et snapshot. Delt af host, skærm og tests. */
export function reduce(s: Snapshot, m: Mutation): Snapshot {
  switch (m.type) {
    case 'team.add':
      if (s.teams.some((t) => t.id === m.team.id)) return s
      return { ...s, teams: [...s.teams, m.team] }
    case 'team.update':
      return { ...s, teams: s.teams.map((t) => (t.id === m.id ? { ...t, ...m.patch } : t)) }
    case 'team.remove':
      return {
        ...s,
        teams: s.teams.filter((t) => t.id !== m.id),
        events: s.events.filter((e) => e.teamId !== m.id),
      }
    case 'score.add':
      if (s.events.some((e) => e.id === m.event.id)) return s
      return { ...s, events: [...s.events, m.event] }
    case 'show.restart':
      return {
        ...s,
        events: [],
        teams: m.keepTeams ? s.teams.map((t) => ({ ...t, powerups: {} })) : [],
        live: {
          ...initialLive(),
          defaultPoints: s.live.defaultPoints,
          wheel: { ...initialWheel(), enabled: s.live.wheel.enabled, fields: s.live.wheel.enabled },
          version: s.live.version + 1,
        },
      }
    case 'score.reset':
      return { ...s, events: [] }
    case 'show.rename':
      return { ...s, title: m.title, subtitle: m.subtitle }
    case 'show.introCues':
      return { ...s, introCues: m.cues }
    case 'live.set':
      return { ...s, live: { ...s.live, ...m.patch, version: s.live.version + 1 } }
  }
}
