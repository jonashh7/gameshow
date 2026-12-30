import { describe, expect, it } from 'vitest'
import { publishBoard, type LiveBreak, publishQuestion, questionSchema, roundSchema, type LiveTimer, type Round } from './content'
import { CHAMPAGNE_SECONDS } from './champagne'
import { publishMap } from './map'
import { NEWS, NEWS_AT, PRIZE_INTRO_SECONDS } from './music'
import { nextAction, TRAVEL_MS, travelMs } from './nextAction'
import { emptySnapshot, type LiveState, type Snapshot } from './types'

const round = (id: string, sort: number, kind: Round['kind'], config = {}) => roundSchema.parse({ id, sort, kind, title: id, config })
const question = (id: string, roundId: string, sort: number, extra = {}) => questionSchema.parse({ id, roundId, sort, prompt: id, category: id, answer: 'svar', ...extra })
const content = {
  rounds: [round('quiz', 0, 'sequence'), round('plade', 1, 'board'), round('ur', 2, 'timer'), round('musik', 3, 'sequence')],
  questions: [
    question('a', 'quiz', 0, { clues: ['x'] }),
    question('b', 'quiz', 1),
    question('felt1', 'plade', 0),
    question('felt2', 'plade', 1),
    question('sang', 'musik', 0, { media: { kind: 'audio', url: 'x.mp3', snippets: [{ seconds: 1, points: 4 }, { seconds: null, points: 1 }] } }),
  ],
}
const team = (id: string, sort: number) => ({ id, name: id, color: '#fff', photoUrl: null, sort })
const snap = (live: Partial<LiveState>): Snapshot => {
  const s = emptySnapshot('t')
  return { ...s, teams: [team('Rød', 0), team('Blå', 1)], live: { ...s.live, isLive: true, scene: 'content', ...live } }
}
const next = (live: Partial<LiveState>, extra = {}) => nextAction({ snapshot: snap(live), content, now: 100_000, ...extra })
const ask = (id: string, step: number, answered: boolean, extra = {}) => {
  const q = content.questions.find((x) => x.id === id)!
  return publishQuestion(q, content.rounds.find((r) => r.id === q.roundId)!, { number: 1, total: 2, step, answered, ...extra })
}
const wheel = (patch: Partial<LiveState['wheel']>) => ({ ...emptySnapshot('t').live.wheel, mode: 'chance' as const, teamId: 'Blå', ...patch })
const spin = { id: 's', startedAt: 0, stoppedAt: 1, result: 'point' as const, slot: 0, frac: 0.5, applied: true }

describe('Næste-knappen', () => {
  it('går fra introen og reglerne på spillepladen til første runde', () => {
    const map = publishMap(content.rounds)
    expect(next({ scene: 'intro', introStartedAt: 0, content: map }).run).toEqual({ do: 'goto', stop: 0 })
    expect(next({ content: map })).toMatchObject({ label: 'Næste runde: quiz', run: { do: 'goto', stop: 0 } })
  })
  it('venter på afgørelsen i VAR-tjekket og fortsætter så showet', () => {
    expect(next({ scene: 'var', resumeScene: 'content', content: ask('a', 0, false) }).run).toBeNull()
    for (const scene of ['var-medhold', 'var-afvist'] as const) expect(next({ scene, resumeScene: 'content', content: ask('a', 0, false) }).run).toEqual({ do: 'resume' })
  })
  it('viser ledetråde, så svaret, så næste spørgsmål og næste runde', () => {
    expect(next({ content: ask('a', 0, false) }).label).toBe('Vis ledetråd 1')
    expect(next({ content: ask('a', 1, false) }).run).toEqual({ do: 'answer' })
    expect(next({ content: ask('a', 1, true) }).run).toMatchObject({ do: 'question', question: { id: 'b' } })
    expect(next({ content: ask('b', 0, true) }).label).toBe('Næste runde: plade')
  })
  it('giver alle hold en tur i en opgave uden svar, lader vinderen spinne og viser så rundens skærm før første spørgsmål', () => {
    const [quiz, ...rest] = content.rounds
    const task = question('lyd', 'quiz', -1, { answer: '' })
    const withTask = { rounds: [quiz, ...rest], questions: [task, ...content.questions] }
    const at = (turn: string | null) => next({ content: publishQuestion(task, quiz, { number: 0, total: 2, step: 0, answered: false, turn }) }, { content: withTask })
    expect(at(null).run).toMatchObject({ do: 'task-team', teamId: 'Rød' })
    expect(at('Rød').run).toMatchObject({ do: 'task-team', teamId: 'Blå' })
    expect(at('Blå')).toMatchObject({ label: 'Vælg det bedste hold nedenfor', run: null })

    const lq = { ...publishQuestion(task, quiz, { number: 0, total: 2, step: 0, answered: false, turn: 'Rød' }), winner: 'Rød' }
    const intro = (seconds: number) =>
      next({ content: { kind: 'wheel-intro', roundId: 'quiz', teamId: 'Rød', startedAt: 100_000 - seconds * 1000, task: lq } }, { content: withTask })
    expect(intro(1)).toMatchObject({ label: 'Spring introen over', run: { do: 'prize-wheel' } })
    expect(intro(PRIZE_INTRO_SECONDS + 0.5).run).toBeNull()
    expect(intro(PRIZE_INTRO_SECONDS + 1)).toMatchObject({ label: 'Start Lykkehjulet', run: { do: 'prize-wheel' } })

    const rules = { label: 'Forklar reglerne', run: { do: 'rules', round: { id: 'quiz' } } }
    const onWheel = (patch: Partial<LiveState['wheel']>) => next({ scene: 'wheel', content: lq, wheel: wheel({ mode: 'buzzer', teamId: 'Rød', ...patch }) }, { content: withTask })
    expect(onWheel({}).label).toBe('Tryk SPIN nedenfor')
    // Kun vinderen spinner, så der er ikke et næste hold.
    expect(onWheel({ spin, spun: ['Rød'] })).toMatchObject(rules)
    expect(next({ content: lq }, { content: withTask })).toMatchObject(rules)
    const shown = { kind: 'round-intro' as const, roundId: 'quiz', number: 1, title: '', subtitle: '', rules: true as const }
    expect(next({ content: shown }, { content: withTask })).toMatchObject({ label: 'Første spørgsmål', run: { do: 'question', question: { id: 'a' } } })
  })
  it('går fra introen gennem breaking news til opgaven', () => {
    const buzz = round('buzz', 0, 'sequence', { introVideo: 'aftraekker', breakingNews: true })
    const withNews = { rounds: [buzz], questions: [question('lyd', 'buzz', 0, { answer: '' })] }
    const at = (seconds: number) =>
      next({ content: { kind: 'round-intro', roundId: 'buzz', number: 1, title: '', subtitle: '', video: 'aftraekker', startedAt: 100_000 - seconds * 1000, news: true } }, { content: withNews })
    expect(at(1).run).toMatchObject({ do: 'news' })
    expect(at(NEWS_AT + 1)).toMatchObject({ label: 'Spring nyheden over', run: { do: 'question', question: { id: 'lyd' } } })
    expect(at(NEWS_AT + NEWS.seconds)).toMatchObject({ label: 'Vis opgaven', run: { do: 'question', question: { id: 'lyd' } } })
  })
  it('holder en rolig pause mellem spørgsmålene i buzzerrunden', () => {
    const buzz = round('buzz', 0, 'sequence', { introVideo: 'aftraekker' })
    const c = { rounds: [buzz], questions: [question('x', 'buzz', 0), question('y', 'buzz', 1)] }
    const answered = (i: number) => publishQuestion(c.questions[i], buzz, { number: i + 1, total: 2, step: 0, answered: true })
    expect(next({ content: answered(0) }, { content: c }).run).toMatchObject({ do: 'break', question: { id: 'y' } })
    const pause: LiveBreak = { kind: 'break', roundId: 'buzz', roundTitle: '', nextId: 'y', number: 2, total: 2, after: null }
    expect(next({ content: pause }, { content: c })).toMatchObject({ label: 'Sidste spørgsmål', run: { do: 'question', question: { id: 'y' } } })
    expect(next({ content: answered(1) }, { content: c }).run?.do).not.toBe('break')
  })
  it('lader sangens egne knapper styre lyden og fører kun videre til svaret', () => {
    expect(next({ content: ask('sang', 0, false) })).toMatchObject({ run: { do: 'answer' }, hint: 'Lyden er ikke spillet endnu' })
    expect(next({ content: ask('sang', 0, false, { mediaPlaying: true, mediaNonce: 1 }) })).toMatchObject({ run: { do: 'answer' }, hint: 'Svar: svar' })
  })
  it('venter på et valgt felt og går videre, når pladen er tom', () => {
    const [, plade] = content.rounds
    const board = (used: string[]) => publishBoard(plade, content.questions.filter((q) => q.roundId === 'plade'), used, null)
    expect(next({ content: board([]) }).run).toEqual({ do: 'pick-tile' })
    expect(next({ content: board(['felt1']) }, { tileId: 'felt1' }).run).toEqual({ do: 'pick-tile' })
    expect(next({ content: board(['felt1']) }, { tileId: 'felt2' }).run).toMatchObject({ do: 'question' })
    expect(next({ content: board(['felt1', 'felt2']) })).toMatchObject({ label: 'Næste runde: ur', hint: 'Lykkehjulet dukker op på vejen', run: { do: 'goto', stop: 2 } })
    // Er hjulet allerede kørt, kommer det ikke igen.
    expect(next({ content: board(['felt1', 'felt2']), progress: 2 }).label).toBe('Næste runde: ur')
  })
  it('giver alle hold en tur på Lykkehjulet, også når det sidste hold begynder', () => {
    const at = (patch: Partial<LiveState['wheel']>) => next({ scene: 'wheel', progress: 2, wheel: wheel(patch) })
    expect(at({})).toMatchObject({ label: 'Tryk SPIN nedenfor', run: null })
    expect(at({ spin: { ...spin, stoppedAt: null, applied: false, result: null } }).run).toBeNull()
    expect(at({ spin: { ...spin, applied: false } }).run).toBeNull()
    expect(at({ spin, spun: ['Blå'] }).run).toEqual({ do: 'wheel-team', teamId: 'Rød' })
    expect(at({ spin, spun: ['Blå', 'Rød'] }).label).toBe('Næste runde: ur')
    // Når alle har spinnet, går knappen videre, også hvis hosten har trykket på et hold igen.
    expect(at({ spin: null, spun: ['Blå', 'Rød'] }).label).toBe('Næste runde: ur')
  })
  it('giver hvert hold to ture med uret på skift', () => {
    const t = (patch: Partial<LiveTimer>) => next({ content: { kind: 'timer', roundId: 'ur', roundTitle: '', subtitle: '', totalMs: 60_000, remainingMs: 60_000, endsAt: null, turn: 1, teamId: 'Rød', ...patch } })
    expect(t({}).run).toBeNull()
    expect(t({ endsAt: 130_000 }).run).toBeNull()
    // På pause kan hosten give turen videre før tid.
    expect(t({ remainingMs: 5000 }).label).toBe('Næste tur: Blå')
    expect(t({ endsAt: 90_000 })).toMatchObject({ label: 'Næste tur: Blå', run: { do: 'timer-ready', turn: 2 } })
    expect(t({ endsAt: 90_000, turn: 2, teamId: 'Blå' }).label).toBe('Næste tur: Rød')
    expect(t({ endsAt: 90_000, turn: 3 }).label).toBe('Næste tur: Blå')
    expect(t({ endsAt: 90_000, turn: 4, teamId: 'Blå' }).label).toBe('Vis stillingen')
  })
  it('viser stillingen én gang efter uret og går så til næste runde', () => {
    const done: LiveTimer = { kind: 'timer', roundId: 'ur', roundTitle: '', subtitle: '', totalMs: 30_000, remainingMs: 30_000, endsAt: 90_000, turn: 4, teamId: 'Blå' }
    expect(next({ content: done })).toMatchObject({ label: 'Vis stillingen', run: { do: 'corks' } })
    // Champagnen kan springes over og er væk, når den er færdig.
    expect(next({ content: done, scene: 'scoreboard', corksAt: 99_000 })).toMatchObject({ label: 'Spring champagnen over', run: { do: 'scoreboard' } })
    expect(next({ content: done, scene: 'scoreboard', corksAt: 100_000 - CHAMPAGNE_SECONDS * 1000 }).label).toBe('Næste runde: musik')
    expect(next({ content: done, scene: 'scoreboard' })).toMatchObject({ label: 'Næste runde: musik', run: { do: 'goto', stop: 4 } })
    // Midt i runden fører knappen stadig tilbage til uret.
    expect(next({ content: { ...done, turn: 1, teamId: 'Rød' }, scene: 'scoreboard' }).run).toEqual({ do: 'content' })
    // Er der ingen runde bagefter, går den til kåringen, der selv viser pointene.
    const last = { ...content, rounds: content.rounds.filter((r) => r.id !== 'musik') }
    expect(next({ content: done }, { content: last }).run).toMatchObject({ do: 'winner' })
  })
  it('finder tilbage fra pause og pointtavle', () => {
    expect(next({ scene: 'pause' }).run).toEqual({ do: 'resume' })
    expect(next({ scene: 'scoreboard', content: ask('a', 0, false) }).run).toEqual({ do: 'content' })
    expect(next({ scene: 'scoreboard', content: ask('a', 0, true) }).run).toMatchObject({ do: 'question' })
  })
  it('kan åbne runden, hvis rejsen på pladen blev afbrudt', () => {
    const map = (startedAt: number) => next({ progress: 0, content: publishMap(content.rounds, { at: 0, from: -1, startedAt }) })
    expect(map(100_000).run).toBeNull()
    expect(map(99_000 - TRAVEL_MS).run).toEqual({ do: 'open', stop: 0 })
  })
  it('lader hosten springe Lykkehjulets intro over og åbner ellers hjulet selv', () => {
    const map = (startedAt: number) => next({ progress: 2, content: publishMap(content.rounds, { at: 2, from: 1, startedAt }) })
    expect(map(100_000 - TRAVEL_MS)).toMatchObject({ label: 'Spring introen over', run: { do: 'open', stop: 2 } })
    expect(map(99_900 - travelMs('chance')).run).toBeNull()
    expect(map(99_000 - travelMs('chance'))).toMatchObject({ label: 'Start Lykkehjulet', run: { do: 'open', stop: 2 } })
  })
  it('holder omkampen uden for ruten og går videre til kåringen efter den', () => {
    const extra = round('omkamp', 9, 'sequence', { tiebreak: true, readAloud: true })
    const q = question('stor mand', 'omkamp', 0, { answer: '74 millioner', phoneAnswer: true, media: { kind: 'youtube', url: 'x', audioOnly: true } })
    const more = { rounds: [...content.rounds, extra], questions: [...content.questions, q] }
    const asked = (answered: boolean) => publishQuestion(q, extra, { number: 1, total: 1, step: 0, answered })
    expect(asked(false)).toMatchObject({ tiebreak: true, closest: true, phoneAnswer: 'text' })
    // En uploadet lydfil har aldrig et billede, så QR-koden bliver, også uden fluebenet "kun lyd".
    const uploaded = { ...q, media: { kind: 'audio' as const, url: 'x.mp3' } }
    expect(publishQuestion(uploaded, extra, { number: 1, total: 1, step: 0, answered: false })).toMatchObject({ prompt: '', closest: true, phoneAnswer: 'text' })
    expect(publishMap(more.rounds)).toEqual(publishMap(content.rounds))
    expect(next({ content: ask('sang', 1, true) }, { content: more }).run).toEqual({ do: 'winner', stop: 5 })
    expect(next({ progress: 4, content: asked(false) }, { content: more })).toMatchObject({ hint: 'Lyden er ikke spillet endnu', run: { do: 'answer' } })
    expect(next({ progress: 4, content: asked(true) }, { content: more }).run).toEqual({ do: 'winner', stop: 5 })
  })
  it('ender med kåringen', () => {
    expect(next({ content: ask('sang', 1, true) }).run).toEqual({ do: 'winner', stop: 5 })
    expect(next({ scene: 'winner' }).run).toBeNull()
  })
})
