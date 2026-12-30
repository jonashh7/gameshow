import type { StartReason } from '../../core/content'

/** Hvorfor et hold begynder, som det står på skærmen. */
export const STARTS: Record<StartReason, string> = {
  points: 'Holdet med færrest point begynder',
  perks: 'Det står lige: færrest fordele begynder',
  draw: 'Alt står lige: der er trukket lod',
}
