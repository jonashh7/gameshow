import { newId } from '../../core/ids'
import { lastUndoable } from '../../core/scores'
import type { Mutation, ScoreEvent } from '../../core/types'

export function scoreMutation(teamId: string, delta: number, reason = ''): Mutation {
  return {
    type: 'score.add',
    event: { id: newId(), teamId, delta, reason, undoOf: null, createdAt: new Date().toISOString() },
  }
}

/** Fortryd den seneste pointændring (flere tryk = flere trin tilbage). */
export function undoMutation(events: ScoreEvent[]): Mutation | null {
  const target = lastUndoable(events)
  if (!target) return null
  return {
    type: 'score.add',
    event: {
      id: newId(),
      teamId: target.teamId,
      delta: -target.delta,
      reason: 'Fortrudt',
      undoOf: target.id,
      createdAt: new Date().toISOString(),
    },
  }
}

export const fmt = (d: number) => (d > 0 ? `+${d}` : String(d))
