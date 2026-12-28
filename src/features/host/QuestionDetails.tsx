import { isTask, maxPointsFor, pointsFor, snippetLabel, snippetsOf, snippetWorth, type Question, type Round } from '../../core/content'

/** Spørgsmål og svar til hosten. `step` viser, hvilke ledetråde der er fremme på skærmen. */
export function QuestionDetails({ round, q, step, points, compact, note = true }: { round: Round; q: Question; step?: number; points?: number; compact?: boolean; /** Vises noten her? */ note?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      {q.prompt && <p className={compact ? 'font-semibold' : 'leading-snug font-bold sm:text-xl'}>{q.prompt}</p>}
      {q.media && (step === undefined || snippetsOf(q).length === 0) && <p className={`text-sm text-white/60 ${step === undefined ? '' : 'hidden sm:block'}`}>{mediaLabel(q)}</p>}
      {q.clues.length > 0 && (
        <ol className="list-inside list-decimal text-sm">
          {q.clues.map((c, i) => (
            <li key={i} className={step === undefined ? 'text-white/70' : i < step ? 'font-semibold text-white' : 'text-white/40'}>
              {c}
            </li>
          ))}
        </ol>
      )}
      <div className={`flex items-baseline gap-2 rounded-lg bg-green-500/15 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2 ${isTask(q) ? 'max-sm:hidden' : ''}`}>
        <span className="text-xs font-bold tracking-widest text-green-300 uppercase">{isTask(q) ? 'Opgave' : 'Svar'}</span>
        <span className={`min-w-0 flex-1 font-extrabold text-green-200 ${compact ? '' : 'leading-snug sm:text-xl'}`}>{isTask(q) ? 'Bedste hold vinder et spin på Lykkehjulet' : q.answer || '—'}</span>
        {!isTask(q) && <span className={`shrink-0 text-sm text-white/50 ${step === undefined ? '' : 'hidden sm:inline'}`}>{maxPointsFor(q, round) ? `1-${maxPointsFor(q, round)}` : snippetsOf(q).length ? snippetsOf(q).map(snippetWorth).join(' / ') : (points ?? pointsFor(q, round))} point</span>}
      </div>
      {note && <Note q={q} />}
    </div>
  )
}

export function Note({ q }: { q: Question }) {
  if (!q.notes) return null
  return (
    <div className="rounded-lg bg-yellow-500/10 px-2.5 py-1.5 text-sm leading-snug sm:px-3 sm:py-2 text-yellow-100">
      <span className="font-bold">Note: </span>
      {q.notes}
    </div>
  )
}

export function mediaLabel(q: Question): string {
  if (!q.media) return ''
  const label = { image: '🖼 Billede', video: '🎬 Video', audio: '🎵 Lyd', youtube: '▶ YouTube' }[q.media.kind]
  if (snippetsOf(q).length) return `${label} i udsnit: ${snippetsOf(q).map(snippetLabel).join(' · ')}`
  return q.zoom ? `${label} (zoom ud)` : label
}
