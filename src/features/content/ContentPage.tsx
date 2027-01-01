import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BOARD_SIZE, guessHint, contentSchema, hasPhoneAnswer, isReadAloud, qrOn, ROUND_KIND_LABEL, ROUND_KINDS, type Content, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { newId } from '../../core/ids'
import { useHostAuth } from '../../core/useHostAuth'
import { LoginForm } from '../host/LoginForm'
import { QuestionEditor } from './QuestionEditor'
import { seedRounds } from './seed'

export function ContentPage() {
  const { showId = '' } = useParams()
  const { needsLogin, loading } = useHostAuth()
  useEffect(() => {
    document.title = 'Indhold · Gameshow'
  }, [])
  if (loading) return null
  if (needsLogin) return <LoginForm />
  return <ContentEditor showId={showId} />
}

function ContentEditor({ showId }: { showId: string }) {
  const { content, load, loading, error, locked, saveRounds, replace } = useContent()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState<string | null>(null)

  useEffect(() => {
    void load(showId)
  }, [load, showId])

  const rounds = roundsSorted(content)

  const addRound = () =>
    saveRounds([
      {
        id: newId(),
        sort: (rounds.at(-1)?.sort ?? -1) + 1,
        kind: 'sequence',
        title: 'Ny runde',
        subtitle: '',
        enabled: true,
        defaultPoints: 1,
        powerupsAllowed: true,
        config: {},
      },
    ])

  if (locked)
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6">
        <h1 className="text-2xl font-black">Quizzen er låst</h1>
        <p className="text-white/70">Spørgsmålene kan ikke rettes. Kopiér quizzen nederst i kontrolpanelet, og ret i kopien, eller lås den op samme sted.</p>
        <Link to="/vaert" className="btn tone c-slate">Kontrolpanel</Link>
      </div>
    )

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-3 pb-24 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/vaert" className="text-sm text-white/60 underline">
            ← Kontrolpanel
          </Link>
          <h1 className="text-2xl font-black">Indhold</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => download(`gameshow-indhold-${showId}.json`, content)}>
            Eksportér JSON
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Importér JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setImportError(null)
              try {
                const parsed = contentSchema.safeParse(JSON.parse(await f.text()))
                if (!parsed.success) throw new Error(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).slice(0, 3).join('; '))
                if (!window.confirm(`Erstat alt indhold med ${parsed.data.rounds.length} runder og ${parsed.data.questions.length} spørgsmål fra filen?`)) return
                replace(withFreshIds(parsed.data))
              } catch (err) {
                setImportError((err as Error).message)
              }
            }}
          />
        </div>
      </header>

      {error && <div className="rounded-xl bg-red-900/60 p-3 text-sm">Kunne ikke gemme: {error}</div>}
      {importError && <div className="rounded-xl bg-red-900/60 p-3 text-sm">Import fejlede: {importError}</div>}
      {loading && <p className="text-white/50">Henter…</p>}

      {!loading && rounds.length === 0 && (
        <div className="card flex flex-col gap-3">
          <p>Der er ingen runder endnu.</p>
          <button className="btn btn-pink" onClick={() => saveRounds(seedRounds())}>
            Opret de 6 runder fra planen
          </button>
        </div>
      )}

      {rounds.map((r, i) => (
        <RoundEditor key={r.id} round={r} index={i} prev={rounds[i - 1]} next={rounds[i + 1]} />
      ))}

      <button className="btn btn-ghost" onClick={addRound}>
        + Tilføj runde
      </button>

      <p className="text-center text-xs text-white/40">Alt gemmes automatisk, når du forlader et felt.</p>
    </div>
  )
}

function RoundEditor({ round, index, prev, next }: { round: Round; index: number; prev?: Round; next?: Round }) {
  const { content, saveRounds, saveQuestions, removeRound } = useContent()
  const [open, setOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const questions = questionsOf(content, round.id)
  const isBoard = round.kind === 'board'
  const save = (patch: Partial<Round>) => saveRounds([{ ...round, ...patch }])
  const swap = (other?: Round) => other && saveRounds([{ ...round, sort: other.sort }, { ...other, sort: round.sort }])

  const addQuestion = () =>
    saveQuestions([
      {
        id: newId(),
        roundId: round.id,
        category: '',
        sort: (questions.at(-1)?.sort ?? -1) + 1,
        prompt: '',
        media: null,
        clues: [],
        zoom: null,
        answer: '',
        notes: '',
        points: null,
        phoneAnswer: false,
      } satisfies Question,
    ])

  return (
    <section className={`card flex flex-col gap-3 ${round.enabled ? '' : 'opacity-60'}`}>
      <div className="flex items-center gap-2">
        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen((o) => !o)}>
          <span className="text-white/40">{open ? '▾' : '▸'}</span>
          <span className="truncate text-lg font-extrabold">
            {index + 1}. {round.title || 'Uden navn'}
          </span>
          <span className="shrink-0 text-sm text-white/50">
            {ROUND_KIND_LABEL[round.kind]}
            {round.kind === 'sequence' && ` · ${questions.length} spm.`}
            {round.kind === 'board' && ` · ${questions.length} af ${BOARD_SIZE} felter`}
            {!round.enabled && ' · slået fra'}
          </span>
        </button>
        <button className="btn btn-ghost min-h-10 px-3" disabled={!prev} onClick={() => swap(prev)} aria-label="Flyt op">
          ↑
        </button>
        <button className="btn btn-ghost min-h-10 px-3" disabled={!next} onClick={() => swap(next)} aria-label="Flyt ned">
          ↓
        </button>
      </div>

      {open && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Rundens navn">
              <input className="input" defaultValue={round.title} onBlur={(e) => e.target.value !== round.title && save({ title: e.target.value })} />
            </Field>
            <Field label="Undertitel (vises på introen)">
              <input
                className="input"
                defaultValue={round.subtitle}
                onBlur={(e) => e.target.value !== round.subtitle && save({ subtitle: e.target.value })}
              />
            </Field>
            <Field label="Rundetype">
              <select className="input" value={round.kind} onChange={(e) => save({ kind: e.target.value as Round['kind'] })}>
                {ROUND_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {ROUND_KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Standardpoint">
              <input
                className="input"
                type="number"
                defaultValue={round.defaultPoints}
                onBlur={(e) => {
                  const v = Math.round(Number(e.target.value))
                  if (Number.isFinite(v) && v !== round.defaultPoints) save({ defaultPoints: v })
                }}
              />
            </Field>
            {round.kind !== 'timer' && (
              <Field label="Flest point, du kan give for et svar (tom = standardpoint)">
                <input
                  className="input"
                  type="number"
                  min={2}
                  max={4}
                  defaultValue={round.config.maxPoints ? Number(round.config.maxPoints) : ''}
                  onBlur={(e) => {
                    const v = e.target.value.trim() === '' ? undefined : Math.min(4, Math.max(2, Math.round(Number(e.target.value))))
                    if (v !== round.config.maxPoints) save({ config: { ...round.config, maxPoints: v } })
                  }}
                />
              </Field>
            )}
            {round.kind !== 'timer' && (
              <Field label="Forkert svar koster">
                <select
                  className="input"
                  value={String(round.config.penalty ?? 0)}
                  onChange={(e) => save({ config: { ...round.config, penalty: e.target.value === 'less1' ? 'less1' : Number(e.target.value) } })}
                >
                  <option value="0">Ingenting</option>
                  <option value="1">1 point</option>
                  <option value="2">2 point</option>
                  <option value="less1">Spørgsmålets point minus 1 (mindst 1)</option>
                </select>
              </Field>
            )}
            <Field label="Hint: gæt rundens emne før introen (valgfrit)">
              <input
                className="input"
                placeholder="Tom = ingen gættelyn"
                defaultValue={guessHint(round)}
                onBlur={(e) => e.target.value.trim() !== guessHint(round) && save({ config: { ...round.config, guessHint: e.target.value.trim() } })}
              />
            </Field>
            {round.kind === 'timer' && (
              <Field label="Timer (sekunder)">
                <input
                  className="input"
                  type="number"
                  min={5}
                  defaultValue={Number(round.config.timerSeconds ?? 60)}
                  onBlur={(e) => save({ config: { ...round.config, timerSeconds: Math.max(5, Math.round(Number(e.target.value) || 60)) } })}
                />
              </Field>
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            <Check label="Runden er med i showet" checked={round.enabled} onChange={(v) => save({ enabled: v })} />
            <Check label="Power-ups må bruges" checked={round.powerupsAllowed} onChange={(v) => save({ powerupsAllowed: v })} />
            {round.kind === 'sequence' && <Check label="Jeg læser selv spørgsmålene op (skjul teksten på skærmen)" checked={isReadAloud(round)} onChange={(v) => save({ config: { ...round.config, readAloud: v } })} />}
            {(guessHint(round) || questions.some(hasPhoneAnswer)) && <Check label="Vis QR-koden til svar på mobilen" checked={qrOn(round)} onChange={(v) => save({ config: { ...round.config, phoneQr: v } })} />}
          </div>

          {(round.kind === 'sequence' || isBoard) && (
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
              {questions.map((q, i) => (
                <QuestionEditor key={q.id} q={q} index={i} prev={questions[i - 1]} next={questions[i + 1]} isBoard={isBoard} />
              ))}
              {isBoard && questions.length > BOARD_SIZE && (
                <p className="text-sm text-yellow-300">Der er kun plads til {BOARD_SIZE} felter. Resten kommer ikke med på pladen.</p>
              )}
              <button className="btn btn-ghost" onClick={addQuestion} disabled={isBoard && questions.length >= BOARD_SIZE}>
                {isBoard ? (questions.length >= BOARD_SIZE ? `Alle ${BOARD_SIZE} felter er brugt` : '+ Tilføj felt') : '+ Tilføj spørgsmål'}
              </button>
            </div>
          )}
          {round.kind === 'timer' && (
            <p className="text-sm text-white/50">Runden spilles med fysiske kort. Skærmen viser rundens navn, undertitel og nedtælling.</p>
          )}

          <button
            className={`btn ${confirmDelete ? 'btn-danger' : 'btn-ghost'} self-start`}
            onClick={() => {
              if (confirmDelete) removeRound(round.id)
              else {
                setConfirmDelete(true)
                setTimeout(() => setConfirmDelete(false), 3000)
              }
            }}
          >
            {confirmDelete ? `Tryk igen: slet runden og ${questions.length} spørgsmål` : 'Slet runde'}
          </button>
        </>
      )}
    </section>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-white/60">
      {label}
      {children}
    </label>
  )
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" className="size-5 accent-pink-500" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

/** Databasen bruger UUID'er, så importerede id'er (f.eks. "r1") udskiftes, og koblingerne bevares. */
function withFreshIds(c: Content): Content {
  const roundIds = new Map(c.rounds.map((r) => [r.id, newId()]))
  return {
    rounds: c.rounds.map((r) => ({ ...r, id: roundIds.get(r.id)! })),
    questions: c.questions
      .filter((q) => roundIds.has(q.roundId))
      .map((q) => ({ ...q, id: newId(), roundId: roundIds.get(q.roundId)! })),
  }
}

function download(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
