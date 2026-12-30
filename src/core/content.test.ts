import { describe, expect, it } from 'vitest'
import { BOARD_SIZE, boardTurn, firstChooser, passOn, qrSetting, DEFAULT_SNIPPETS, gain, givesFor, guessHint, introPenalty, introVideo, publishGuess, nextTeam, penaltyFor, penaltyRange, publishBoard, publishQuestion, revealSteps, roundTimerMs, timerLeft, usedTiles, type LiveTimer, type Question, type Round } from './content'

const round: Round = {
  id: 'r',
  sort: 0,
  kind: 'sequence',
  title: 'R',
  subtitle: '',
  enabled: true,
  defaultPoints: 2,
  powerupsAllowed: true,
  config: {},
}
const q: Question = {
  id: 'q',
  roundId: 'r',
  sort: 0,
  category: 'KATEGORI',
  prompt: 'Hvem?',
  media: { kind: 'image', url: 'x.jpg' },
  clues: ['a', 'b', 'c'],
  zoom: { start: 5, x: 10, y: 20 },
  answer: 'HEMMELIGT',
  notes: 'NOTE',
  points: null,
  phoneAnswer: false,
}

describe('publishQuestion', () => {
  it('never leaks answer, notes or unrevealed clues', () => {
    for (let step = 0; step <= revealSteps(q); step++) {
      const json = JSON.stringify(publishQuestion(q, round, { number: 1, total: 1, step, answered: false }))
      expect(json).not.toContain('HEMMELIGT')
      expect(json).not.toContain('NOTE')
    }
    const p1 = publishQuestion(q, round, { number: 1, total: 1, step: 1, answered: false })
    expect(p1.clues).toEqual(['a'])
  })

  it('reveals answer and fully zooms out when answered', () => {
    const p = publishQuestion(q, round, { number: 1, total: 1, step: 3, answered: true })
    expect(p.answer).toBe('HEMMELIGT')
    expect(p.zoom?.scale).toBe(1)
    expect(p.points).toBe(2)
  })

  it('lader hosten vælge 1-3 point, men kun når spørgsmålet ikke har sine egne', () => {
    const judged = { ...round, config: { maxPoints: 3 } }
    const at = { number: 1, total: 1, step: 0, answered: false }
    expect(publishQuestion(q, judged, at).maxPoints).toBe(3)
    expect(publishQuestion({ ...q, points: 1 }, judged, at).maxPoints).toBeUndefined()
    expect(publishQuestion(q, round, at)).not.toHaveProperty('maxPoints')
  })

  it('giver telefonen ja/nej eller et skrivefelt, medmindre QR-koden er slået fra', () => {
    const at = { number: 1, total: 1, step: 0, answered: false }
    const written = { ...q, media: null, zoom: null, phoneAnswer: true }
    expect(publishQuestion(written, round, at).phoneAnswer).toBe('text')
    for (const answer of ['JA', 'nej', 'Nej, det var i 2025']) expect(publishQuestion({ ...written, answer }, round, at).phoneAnswer).toBe('yesno')
    for (const answer of ['Jakob', 'Nejsum']) expect(publishQuestion({ ...written, answer }, round, at).phoneAnswer).toBe('text')
    // 'bonus': kun QR-kode, når der skal skrives, og ja/nej kan stadig slås til
    const yesNo = { ...written, answer: 'JA' }
    const bonus = { ...round, config: { phoneQr: 'bonus' } }
    expect(publishQuestion(written, bonus, at)).toHaveProperty('phoneAnswer', 'text')
    expect(publishQuestion(yesNo, bonus, at)).not.toHaveProperty('phoneAnswer')
    expect(qrSetting(bonus, true, yesNo)).toBe(true)
    expect(qrSetting({ ...round, config: { phoneQr: true } }, false, yesNo)).toBe('bonus')
    expect(qrSetting(bonus, false, written)).toBe(false)
    expect(qrSetting({ ...round, config: { phoneQr: false } }, true, written)).toBe('bonus')
    expect(publishQuestion(written, { ...round, config: { phoneQr: false } }, at)).not.toHaveProperty('phoneAnswer')
    expect(publishQuestion({ ...q, phoneAnswer: true }, round, at)).not.toHaveProperty('phoneAnswer')
    expect(publishQuestion(q, round, at)).not.toHaveProperty('phoneAnswer')
  })

  it('giver også gættelynen et skrivefelt, medmindre QR-koden er slået fra', () => {
    const secret = { ...round, config: { guessHint: 'Hint' } }
    expect(publishGuess(secret).phoneAnswer).toBe('text')
    expect(publishGuess({ ...secret, config: { ...secret.config, phoneQr: false } })).not.toHaveProperty('phoneAnswer')
  })

  it('zooms out gradually', () => {
    const scales = [0, 1, 2, 3].map((step) => publishQuestion(q, round, { number: 1, total: 1, step, answered: false }).zoom!.scale)
    expect(scales[0]).toBe(5)
    for (let i = 1; i < scales.length; i++) expect(scales[i]).toBeLessThan(scales[i - 1])
    expect(scales[3]).toBeGreaterThan(1)
  })
})

describe('musikquiz', () => {
  const song: Question = { ...q, clues: [], zoom: null, points: 9, media: { kind: 'audio', url: 'x.mp3', snippets: [{ seconds: 1, points: 4 }, { seconds: 3, points: 2 }, { seconds: null, points: 1 }] } }
  const ask = (step: number, answered = false) => publishQuestion(song, round, { number: 1, total: 1, step, answered })

  it('gives fewer points the more of the song is played', () => {
    expect(revealSteps(song)).toBe(2)
    expect([0, 1, 2, 3].map((s) => ask(s).points)).toEqual([4, 2, 1, 1])
    expect([0, 1, 2].map((s) => ask(s).snippet)).toEqual([0, 1, 2])
    expect(ask(1, true).points).toBe(2)
    expect(JSON.stringify(ask(2))).not.toContain('HEMMELIGT')
  })

  it('leaves songs without snippets, and pictures, as they were', () => {
    const plain = publishQuestion({ ...song, media: { kind: 'audio', url: 'x.mp3' } }, round, { number: 1, total: 1, step: 0, answered: false })
    expect(plain.points).toBe(9)
    expect(plain.snippet).toBeUndefined()
    expect(revealSteps({ ...song, media: { ...song.media!, kind: 'image' } })).toBe(0)
  })
})

describe('introvideo', () => {
  it('only accepts videos that ship with the app', () => {
    expect(introVideo(round)).toBeNull()
    expect(introVideo({ ...round, config: { introVideo: 'finale' } })).toBe('finale')
    expect(introVideo({ ...round, config: { introVideo: 'https://example.com' } })).toBeNull()
  })
})

describe('gættelyn', () => {
  it('publishes the hint but never the secret topic', () => {
    const r: Round = { ...round, title: 'HEMMELIG', subtitle: 'OGSÅ HEMMELIG', config: { guessHint: ' Et hint ' } }
    expect(publishGuess(r)).toEqual({ kind: 'guess', roundId: 'r', hint: 'Et hint', phoneAnswer: 'text' })
    expect(guessHint(round)).toBe('')
  })
})

describe('kategoriplade', () => {
  const board: Round = { ...round, kind: 'board', config: { used: ['q1'] } }
  const qs = Array.from({ length: 10 }, (_, i) => ({ ...q, id: `q${i}` }))

  it('shows at most 8 tiles and never leaks questions or answers', () => {
    const b = publishBoard(board, [{ ...q, id: 'tom', prompt: '', media: null }, ...qs], [], null)
    expect(b.tiles.map((t) => t.id)).toEqual(qs.slice(0, BOARD_SIZE).map((x) => x.id))
    const json = JSON.stringify(b)
    for (const secret of ['HEMMELIGT', 'NOTE', 'Hvem?']) expect(json).not.toContain(secret)
  })

  it('remembers used tiles across rounds, but lets live state win', () => {
    expect(usedTiles(board, null)).toEqual(['q1'])
    const intro = { kind: 'round-intro', roundId: 'r', number: 1, title: '', subtitle: '' } as const
    expect(usedTiles(board, intro)).toEqual(['q1'])
    expect(usedTiles(board, publishBoard(board, qs, ['q1', 'q2'], null))).toEqual(['q1', 'q2'])
    expect(usedTiles(board, { ...publishBoard(board, qs, ['q3'], null), roundId: 'anden' })).toEqual(['q1'])
  })

  it('carries used tiles on the question so the board can be restored', () => {
    const p = publishQuestion(q, board, { number: 1, total: 1, step: 0, answered: false, used: ['q'] })
    expect(usedTiles(board, p)).toEqual(['q'])
    expect(p.category).toBe('KATEGORI')
    expect(publishQuestion(q, round, { number: 1, total: 1, step: 0, answered: false }).category).toBeUndefined()
  })

  it('sender aldrig spørgsmålet til skærmen, og billedet først sammen med svaret', () => {
    const image = { kind: 'image' as const, url: 'https://x/svar.jpg', credit: 'Foto: X' }
    const ask = (answered: boolean, p = {}) => publishQuestion({ ...q, zoom: null, media: image, ...p }, board, { number: 1, total: 1, step: 0, answered })
    expect(ask(false)).toMatchObject({ prompt: '', media: null, answer: null, readAloud: true })
    expect(ask(true)).toMatchObject({ prompt: '', media: image, answer: q.answer })
    expect(ask(false, { zoom: { start: 6, x: 50, y: 50 } }).media).toEqual(image) // et zoombillede er selve spørgsmålet
    expect(ask(false, { media: { kind: 'audio', url: 'https://x/a.mp3' } }).media).not.toBeNull()
  })

  it('passes the turn on after a revealed answer, counted from the team that picked', () => {
    const ids = ['a', 'b', 'c']
    const ask = (answered: boolean, turn: string) => publishQuestion(q, board, { number: 1, total: 1, step: 0, answered, turn, opener: 'a' })
    expect(boardTurn(board, null, ids)).toBeNull() // ingen er begyndt endnu
    expect(boardTurn(board, ask(false, 'a'), ids)).toBe('a')
    expect(boardTurn(board, ask(true, 'a'), ids)).toBe('b')
    expect(boardTurn(board, ask(true, 'b'), ids)).toBe('b') // b overtog, men b er stadig den næste
    expect(boardTurn(board, publishBoard(board, qs, [], 'c'), ids)).toBe('c')
    expect(boardTurn(board, publishBoard(board, qs, [], 'slettet'), ids)).toBeNull()
    expect(boardTurn(board, null, [])).toBeNull()
    expect(nextTeam(ids, 'c')).toBe('a')
  })

  it('lader holdet med færrest point begynde, så det med færrest fordele, og ellers trækkes der lod', () => {
    const t = (id: string, points: number, perks = 0) => ({ id, points, perks })
    expect(firstChooser([t('a', 3), t('b', 2, 4)])).toEqual({ teamId: 'b', why: 'points' })
    expect(firstChooser([t('a', 3, 1), t('b', 3)])).toEqual({ teamId: 'b', why: 'perks' })
    expect(firstChooser([t('a', 0), t('b', 0)], null, () => 0.9)).toEqual({ teamId: 'b', why: 'draw' })
    expect(firstChooser([t('a', 0), t('b', 0)], null, () => 0.1)).toEqual({ teamId: 'a', why: 'draw' })
    expect(firstChooser([t('a', 0), t('b', 0)], 'b', () => 0.1)).toEqual({ teamId: 'b', why: 'draw' }) // der trækkes kun lod én gang
    expect(firstChooser([t('a', 1), t('b', 0)], 'a')?.teamId).toBe('b')
    expect(firstChooser([])).toBeNull()
  })

  it('giver chancen videre ved et forkert svar, én gang til hvert hold', () => {
    const ask = (turn: string | null, missed: string[] = []) => publishQuestion(q, board, { number: 1, total: 1, step: 0, answered: false, turn, opener: 'b', missed })
    expect(passOn(ask('b'), ['a', 'b'])).toEqual({ missed: ['b'], turn: 'a' })
    expect(passOn(ask('a', ['b']), ['a', 'b'])).toEqual({ missed: ['b', 'a'], turn: null })
    expect(passOn(ask(null, ['b', 'a']), ['a', 'b'])).toEqual({})
    expect(passOn(ask('b'), ['a', 'b', 'c'])).toEqual({ missed: ['b'], turn: 'c' })
  })
})

describe('timer', () => {
  const t: LiveTimer = { kind: 'timer', roundId: 'r', roundTitle: '', subtitle: '', totalMs: 60_000, remainingMs: 60_000, endsAt: 100_000 }
  it('counts down, stops at zero and stands still when paused', () => {
    expect(timerLeft(t, 55_000)).toBe(45_000)
    expect(timerLeft(t, 200_000)).toBe(0)
    expect(timerLeft(t, 0)).toBe(60_000) // skæve ure må ikke give ekstra tid
    expect(timerLeft({ ...t, endsAt: null, remainingMs: 12_000 }, 200_000)).toBe(12_000)
  })
  it('uses 60 seconds unless the round says otherwise', () => {
    expect(roundTimerMs(round)).toBe(60_000)
    expect(roundTimerMs({ ...round, config: { timerSeconds: 45 } })).toBe(45_000)
  })
})

describe('minuspoint for forkert svar', () => {
  const plain = { ...q, media: null, clues: [], zoom: null }
  const less1 = { ...round, config: { penalty: 'less1' } }

  it('koster i finalen spørgsmålets point minus 1, dog mindst 1', () => {
    expect([1, 2, 3].map((points) => penaltyFor({ ...plain, points }, less1))).toEqual([1, 1, 2])
    expect(penaltyRange(less1, [1, 2, 3].map((points) => ({ ...plain, points })))).toBe('1-2')
  })

  it('koster et fast antal i andre runder, også når point afhænger af udsnittet', () => {
    const fixed = { ...round, config: { penalty: 1 } }
    const song: Question = { ...plain, media: { kind: 'audio', url: 'x.mp3', snippets: [{ seconds: 1, points: 3 }, { seconds: null, points: 2 }] } }
    for (const step of [0, 1]) expect(publishQuestion(song, fixed, { number: 1, total: 1, step, answered: false }).penalty).toBe(1)
    expect(penaltyRange(fixed, [plain, song])).toBe('1')
  })

  it('lader det nærmeste hold vinde, når holdene skriver et tal', () => {
    const written = { ...plain, phoneAnswer: true, answer: '5 dage' }
    const at = { number: 1, total: 1, step: 0, answered: false }
    const live = publishQuestion(written, less1, at)
    expect(live).toMatchObject({ closest: true, phoneAnswer: 'text' })
    expect(live).not.toHaveProperty('penalty')
    for (const other of [{ ...written, answer: '37,0 grader i Ødum og Odense' }, { ...written, phoneAnswer: false }]) expect(publishQuestion(other, less1, at)).not.toHaveProperty('closest')
  })

  it('viser først prisen på regelskærmen, når breaking news bryder ind i introen', () => {
    const news = { ...round, config: { penalty: 1, introVideo: 'aftraekker', breakingNews: true } }
    expect(introPenalty(news, [plain])).toBe('')
    expect(introPenalty(news, [plain], true)).toBe('1')
    expect(introPenalty({ ...news, config: { penalty: 1, introVideo: 'mixtape' } }, [plain])).toBe('1')
  })

  it('koster ikke noget i opgaver, ved skriftlige svar og i runder uden reglen', () => {
    const fixed = { ...round, config: { penalty: 1 } }
    expect(penaltyFor({ ...plain, answer: '' }, fixed)).toBe(0)
    expect(penaltyFor({ ...plain, phoneAnswer: true }, fixed)).toBe(0)
    expect(publishQuestion(plain, round, { number: 1, total: 1, step: 0, answered: false })).not.toHaveProperty('penalty')
    expect(penaltyRange(round, [plain])).toBe('')
  })
})

it('sender ikke spørgsmålet til skærmen, før svaret afsløres, når hosten selv læser op', () => {
  const aloud = { ...round, config: { readAloud: true } }
  const at = { number: 1, total: 1, step: 0 }
  expect(JSON.stringify(publishQuestion(q, aloud, { ...at, answered: false }))).not.toContain('Hvem?')
  expect(publishQuestion(q, aloud, { ...at, answered: true }).prompt).toBe('Hvem?')
})

describe('musikrundens point', () => {
  const song: Question = {
    id: 's', roundId: 'r', sort: 0, category: '', prompt: 'Hvem og hvad?', answer: 'Titel – Kunstner', notes: '', points: null, clues: [], zoom: null, phoneAnswer: false,
    media: { kind: 'audio', url: 'x.mp3', snippets: DEFAULT_SNIPPETS },
  }
  const round: Round = { id: 'r', sort: 0, kind: 'sequence', title: 'MIXTAPE 2026', subtitle: '', enabled: true, defaultPoints: 1, powerupsAllowed: true, config: {} }
  const at = (step: number, answered = false) => publishQuestion(song, round, { number: 1, total: 4, step, answered })

  it('kræver både kunstner og titel for de tre første stykker', () => {
    for (const [step, points] of [3, 2, 2].entries()) {
      expect(gain(at(step))).toBe(`${points}`)
      expect(givesFor(at(step), at(step).points)).toEqual([points])
    }
  })
  it('giver 1 for hver, når hele sangen spilles, også efter svaret', () => {
    for (const answered of [false, true]) {
      expect(gain(at(3, answered))).toBe('1-2')
      expect(givesFor(at(3, answered), 2)).toEqual([1, 2])
    }
  })
})
