import { describe, expect, it } from 'vitest'
import type { LiveMap, LiveQuestion, LiveTimer } from './content'
import { emptyHistory, restore, stepBefore, track, type StepHistory } from './stepBack'
import { initialLive, type LiveState } from './types'
import { initialWheel } from './wheel'

const NOW = 1_000_000
const RULES: LiveMap = { kind: 'map', roundId: '', stops: [] }
const question = (id: string, answer: string | null = null, extra: Partial<LiveQuestion> = {}) =>
  ({ kind: 'question', roundId: 'r', questionId: id, step: 0, answer, mediaPlaying: false, ...extra }) as LiveQuestion
const timer = (turn: number, extra: Partial<LiveTimer> = {}): LiveTimer => ({
  kind: 'timer', roundId: 't', roundTitle: '', subtitle: '', totalMs: 30_000, remainingMs: 30_000, endsAt: null, turn, ...extra,
})

/** En lille host: viser billeder efter hinanden og kan gå tilbage. */
function host() {
  let live: LiveState = { ...initialLive(), isLive: true }
  let h: StepHistory = emptyHistory()
  const show = (patch: Partial<LiveState>, tile: string | null = null, now = NOW) => {
    live = { ...live, ...patch }
    h = track(h, live, tile, now)
  }
  const back = (now = NOW) => {
    const step = stepBefore(h)
    if (step) show(restore(step, live, RULES, now), null, now)
    return step
  }
  return { show, back, live: () => live, history: () => h }
}
const on = (content: LiveState['content']) => ({ scene: 'content' as const, content })

describe('Tilbage', () => {
  it('fortryder svaret og derefter spørgsmålet', () => {
    const t = host()
    t.show(on(question('a')))
    t.show(on(question('a', 'JA')))
    t.show(on(question('b')))
    t.back()
    expect(t.live().content).toMatchObject({ questionId: 'a', answer: 'JA' })
    t.back()
    expect(t.live().content).toMatchObject({ questionId: 'a', answer: null })
    expect(t.back()).toBeNull()
  })
  it('regner stillingen og pausen for en afstikker', () => {
    const t = host()
    t.show(on(question('a')))
    t.show(on(question('b')))
    t.show({ scene: 'scoreboard' })
    t.show({ scene: 'content' })
    t.show({ scene: 'pause', resumeScene: 'content' })
    t.back() // væk fra pausen
    expect(t.live()).toMatchObject({ scene: 'content', resumeScene: null, content: { questionId: 'b' } })
    t.back()
    expect(t.live().content).toMatchObject({ questionId: 'a' })
  })
  it('går fra VAR-tjekket tilbage til det, der var i gang', () => {
    const t = host()
    t.show(on(question('a')))
    t.show(on(question('b')))
    t.show({ scene: 'var', resumeScene: 'content' })
    t.show({ scene: 'var-afvist' })
    t.back()
    expect(t.live()).toMatchObject({ scene: 'content', resumeScene: null, content: { questionId: 'b' } })
  })
  it('springer rejsen på spillepladen over og husker, hvor langt showet var', () => {
    const t = host()
    t.show({ ...on(question('a', 'JA')), progress: 0 })
    t.show({ ...on({ ...RULES, at: 1, from: 0, startedAt: NOW }), progress: 1 })
    expect(stepBefore(t.history())).toMatchObject({ progress: 0 })
    t.show({ ...on({ kind: 'round-intro', roundId: 'r2', number: 2, title: '', subtitle: '' }), progress: 1 })
    t.back()
    expect(t.live()).toMatchObject({ progress: 0, content: { questionId: 'a' } })
  })
  it('går fra reglerne efter opgaven tilbage til opgaven og ikke forbi introen', () => {
    const t = host()
    const intro = { kind: 'round-intro', roundId: 'r', number: 1, title: '', subtitle: '' } as const
    t.show(on(intro))
    t.show(on(question('opgave', null, { task: true, turn: 'h1' })))
    t.show(on({ ...intro, rules: true }))
    t.back()
    expect(t.live().content).toMatchObject({ questionId: 'opgave' })
    t.back()
    expect(t.live().content).toEqual(intro)
  })
  it('gør feltet på kategoripladen ledigt igen og husker valget', () => {
    const t = host()
    const board = (used: string[]) => on({ kind: 'board', roundId: 'k', roundTitle: '', tiles: [], used, turn: 'h1' } as never)
    t.show(board([]))
    t.show(on(question('q3', null, { used: ['q3'] })), 'q3')
    expect(t.back()).toMatchObject({ tile: 'q3' })
    expect(t.live().content).toMatchObject({ kind: 'board', used: [] })
  })
  it('stopper uret og sangen i det billede, der vises igen', () => {
    const t = host()
    t.show(on(timer(1, { endsAt: NOW + 20_000 })))
    t.show(on(timer(2)), null, NOW + 5000)
    t.back(NOW + 60_000)
    expect(t.live().content).toMatchObject({ turn: 1, endsAt: null, remainingMs: 15_000 })
    t.show(on(question('a', null, { mediaPlaying: true, snippet: 2 })))
    t.show(on(question('b')))
    t.back()
    expect(t.live().content).toMatchObject({ mediaPlaying: false, snippet: 2 })
  })
  it('regner ikke musikstykkerne for skridt', () => {
    const t = host()
    t.show(on(question('a', null, { step: 0, snippet: 0 })))
    t.show(on(question('a', null, { step: 1, snippet: 1 })))
    expect(stepBefore(t.history())).toBeNull()
  })
  it('viser spillepladen i stedet for en intro, der er slut', () => {
    const t = host()
    t.show({ scene: 'intro', content: RULES, introStartedAt: NOW })
    t.show(on(question('a')))
    t.back(NOW + 120_000)
    expect(t.live()).toMatchObject({ scene: 'content', content: { kind: 'map' } })
    expect(stepBefore(t.history())).toBeNull()
  })
  it('åbner hjulet igen uden at glemme, hvem der har spinnet', () => {
    const t = host()
    t.show(on(RULES))
    t.show({ scene: 'wheel', wheel: { ...initialWheel(), mode: 'chance', spun: [] } })
    t.show({ wheel: { ...initialWheel(), mode: 'chance', spun: ['h1', 'h2'] } })
    t.show(on(question('a')))
    t.back()
    expect(t.live()).toMatchObject({ scene: 'wheel', wheel: { spun: ['h1', 'h2'] } })
  })
  it('begynder forfra, når showet ikke er live', () => {
    const t = host()
    t.show(on(question('a')))
    t.show(on(question('b')))
    t.show({ isLive: false })
    expect(t.history()).toEqual(emptyHistory())
  })
})
