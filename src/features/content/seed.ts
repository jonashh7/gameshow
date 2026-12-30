import type { Round } from '../../core/content'
import { newId } from '../../core/ids'

/** De seks runder fra projektplanen, uden spørgsmål. */
export function seedRounds(): Round[] {
  const r = (sort: number, kind: Round['kind'], title: string, subtitle: string, extra: Partial<Round> = {}): Round => ({
    id: newId(),
    sort,
    kind,
    title,
    subtitle,
    enabled: true,
    defaultPoints: 1,
    powerupsAllowed: true,
    config: {},
    ...extra,
  })
  return [
    r(0, 'sequence', 'Var det 2026?', 'Skete det i 2026? Hold JA eller NEJ op!', { config: { introVideo: 'var-det' } }),
    r(1, 'board', 'Kategorier', 'Vælg en kategori og et felt', { config: { introVideo: 'fri-kategori' } }),
    r(2, 'sequence', 'MIXTAPE 2026', 'Buzz ind, når I kender sangen', { config: { introVideo: 'mixtape' } }),
    r(3, 'timer', 'Kort sagt', 'Forklar ordet uden at sige de forbudte ord', { config: { timerSeconds: 30, introVideo: 'kort-sagt' } }),
    r(4, 'sequence', 'Hvad tænker jeg på?', 'Hurtigste hold får chancen', { config: { introVideo: 'aftraekker', breakingNews: true } }),
    r(5, 'sequence', 'Alle hader TV 2', 'Finalen', { powerupsAllowed: false }),
  ]
}
