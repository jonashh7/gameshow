import { describe, expect, it } from 'vitest'
import { contentSchema } from './content'
import { matchSongs, songQuestions } from './songMatch'

const questions = [
  { id: 'agf', answer: 'AGF, danske mestre for første gang i 40 år' },
  { id: 'vil', answer: 'Vil du noget? – Guldimund og Saveus' },
  { id: 'desperado', answer: 'Desperado – Annika' },
  { id: 'udenfor', answer: 'Dét der udenfor – The Minds of 99' },
  { id: 'flue', answer: 'Flue i et spind – APHACA' },
]

describe('matchSongs', () => {
  it('finder alle fem sange ud fra filnavnene', () => {
    const files = [
      'Dét Der Udenfor_256p.mp3'.normalize('NFD'), // sådan skriver en Mac é
      'Vil du noget_256p.mp3',
      'Flue i et spind_256p.mp3',
      'Annika - Desperado_256p.mp3',
      'AGF - De modigste helte fra byenProject A_256p.mp3',
    ]
    const { matched, unmatched } = matchSongs(files, questions)
    expect(Object.fromEntries(matched)).toEqual({ udenfor: 0, vil: 1, flue: 2, desperado: 3, agf: 4 })
    expect(unmatched).toEqual([])
  })

  it('gætter ikke på en fremmed fil', () => {
    const { matched, unmatched } = matchSongs(['Den der sang.mp3'], questions)
    expect(matched.size).toBe(0)
    expect(unmatched).toEqual([0])
  })

  it('bruger kun hvert spørgsmål én gang', () => {
    const { matched, unmatched } = matchSongs(['Desperado.mp3', 'Annika - Desperado.mp3'], questions)
    expect(matched.get('desperado')).toBe(1)
    expect(unmatched).toEqual([0])
  })
})

it('songQuestions tager kun sange uden billede fra runder, der er med', () => {
  const youtube = { kind: 'youtube', url: 'x', audioOnly: true }
  const c = contentSchema.parse({
    rounds: [
      { id: 'b', sort: 2, kind: 'sequence', title: 'B' },
      { id: 'a', sort: 1, kind: 'sequence', title: 'A' },
      { id: 'gemt', sort: 0, kind: 'sequence', title: 'Gemt', enabled: false },
    ],
    questions: [
      { id: '1', roundId: 'b', sort: 0, media: youtube },
      { id: '2', roundId: 'a', sort: 0, media: youtube },
      { id: '3', roundId: 'gemt', sort: 0, media: youtube },
      { id: '4', roundId: 'a', sort: 1, media: { ...youtube, audioOnly: false } },
    ],
  })
  expect(songQuestions(c).map((q) => q.id)).toEqual(['2', '1'])
})
