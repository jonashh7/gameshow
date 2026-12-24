import type { Content, Question } from './content'

/** Spørgsmål, hvor kun lyden bruges, og sangen derfor kan spilles fra en fil på computeren i stedet for YouTube. */
export const canUseSongFile = (media: Question['media']) => media?.kind === 'youtube' && !!media.audioOnly

/** Sangene i de runder, der er med i showet, i showets rækkefølge. */
export function songQuestions(c: Content): Question[] {
  const sort = new Map(c.rounds.filter((r) => r.enabled).map((r) => [r.id, r.sort]))
  return c.questions
    .filter((q) => sort.has(q.roundId) && canUseSongFile(q.media))
    .sort((a, b) => sort.get(a.roundId)! - sort.get(b.roundId)! || a.sort - b.sort)
}

/** Ord, der er for almindelige til at kende en sang på. */
const COMMON = new Set(['der', 'det', 'den', 'du', 'de', 'en', 'et', 'er', 'og', 'for', 'fra', 'til', 'med', 'jeg', 'the', 'and', 'of', 'mp3', 'feat'])

const words = (s: string) =>
  new Set(
    s
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 1 && !COMMON.has(w)),
  )

/**
 * Finder ud af, hvilken fil der hører til hvilket spørgsmål, ved at sammenligne filnavnet med svaret.
 * Bedste match først, og hver fil og hvert spørgsmål bruges kun én gang.
 */
export function matchSongs(files: string[], questions: Pick<Question, 'id' | 'answer'>[]): { matched: Map<string, number>; unmatched: number[] } {
  const pairs = files.flatMap((name, file) => {
    const inName = words(name.replace(/\.\w+$/, ''))
    return questions.map((q) => ({
      file,
      id: q.id,
      score: [...words(q.answer)].reduce((sum, w) => sum + (inName.has(w) ? w.length : 0), 0),
    }))
  })
  const matched = new Map<string, number>()
  const taken = new Set<number>()
  for (const p of pairs.sort((a, b) => b.score - a.score)) {
    if (p.score < 3 || matched.has(p.id) || taken.has(p.file)) continue
    matched.set(p.id, p.file)
    taken.add(p.file)
  }
  return { matched, unmatched: files.map((_, i) => i).filter((i) => !taken.has(i)) }
}
