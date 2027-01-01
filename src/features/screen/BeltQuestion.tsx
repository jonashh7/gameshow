import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { BELT_POINTS, beltHolder } from '../../core/belt'
import { gain, isSoundOnly, type LiveQuestion } from '../../core/content'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { Belt } from './Belt'
import { Burst } from './Burst'
import { LAST_MS, levelOf, Transition, TRANSITION_MS } from './FinaleQuestion'
import { MediaView } from './MediaView'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'

/** Kampen, der sidst fik sin overgang, så den ikke spiller igen efter stillingen eller et VAR-tjek. */
let introduced = ''

/**
 * Runden om mesterbæltet: hvert spørgsmål er en kamp, og holdet, der vinder den, tager bæltet.
 * Ledetråde læser hosten op, så skærmen kun viser, hvad kampen er værd, og hvem der har bæltet. Andre spørgsmål har et billede eller en sang.
 */
export function BeltQuestion({ q, teams }: { q: LiveQuestion; teams: Team[] }) {
  const events = useShow((s) => s.snapshot.events)
  const holder = teams.find((t) => t.id === beltHolder(events, q.beltFrom ?? 0)) ?? null
  const winner = teams.find((t) => t.id === q.beltWon)
  const last = q.number >= q.total
  const answered = q.answer !== null
  const [calm, setCalm] = useState(() => answered || introduced === q.questionId)
  useEffect(() => {
    introduced = q.questionId
    if (calm) return
    playFx('foering')
    const bell = setTimeout(() => playFx('ringklokke'), 1100)
    const t = setTimeout(() => setCalm(true), last ? LAST_MS : TRANSITION_MS)
    return () => {
      clearTimeout(bell)
      clearTimeout(t)
    }
  }, [q.questionId, calm, last])

  return (
    <motion.div className="absolute inset-0 font-retro font-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} data-belt>
      <div className="absolute -inset-[200px]" style={{ background: 'radial-gradient(ellipse at 50% 42%, #5a1236, #0b0614 72%)' }} />
      {winner ? (
        <BeltWon team={winner} />
      ) : (
        <>
          <div className="absolute inset-x-[90px] top-[40px] flex h-[84px] items-center justify-between">
            <span className={`text-[64px] leading-none ${last ? 'neon-pink' : 'neon-cyan'}`}>{last ? 'HOVEDKAMPEN' : `KAMP ${q.number} AF ${q.total}`}</span>
            {(answered || q.media) && <Holder team={holder} small />}
          </div>
          {answered ? <Answer q={q} /> : q.media ? <Picture q={q} /> : <Calm q={q} holder={holder} />}
        </>
      )}
      <AnimatePresence>{!calm && !answered && <Transition number={q.number} level={levelOf(q.number, q.total)} end={last ? { words: ['HOVED', 'KAMPEN'], size: 250 } : undefined} />}</AnimatePresence>
    </motion.div>
  )
}

/** Mens der læses op: helt stille. */
function Calm({ q, holder }: { q: LiveQuestion; holder: Team | null }) {
  return (
    <>
      <div className="absolute inset-x-0 top-[140px] flex justify-center">
        <Holder team={holder} />
      </div>
      <div className="absolute inset-x-0 bottom-[46px] flex items-end justify-center gap-[60px]">
        <Price label="RIGTIGT" value={`+${q.points}`} color="#39ff88" />
        {q.clue && <Clues {...q.clue} />}
        {q.penalty ? <Price label="FORKERT" value={`−${q.penalty}`} color="#ff4d6d" /> : null}
      </div>
    </>
  )
}

function Price({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex h-[300px] w-[420px] flex-col items-center justify-center rounded-[40px] border-[6px] bg-black/85" style={{ borderColor: color }}>
      <span className="text-[38px] tracking-[0.12em] text-white">{label}</span>
      <span className="text-[170px] leading-[1.1]" style={{ color }}>
        {value}
      </span>
    </div>
  )
}

/** Hvor mange ledetråde der er læst op, og hvad et svar er værd ved hver af dem. */
function Clues({ at, total }: { at: number; total: number }) {
  return (
    <div className="flex h-[300px] w-[620px] flex-col items-center justify-center gap-8">
      <span className="text-[46px] text-white">{at === 0 ? 'GØR JER KLAR' : `LEDETRÅD ${at} AF ${total}`}</span>
      <div className="flex gap-7">
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
          <div
            key={n}
            className="flex size-[110px] items-center justify-center rounded-full border-[7px] text-[54px]"
            style={{ borderColor: n === at ? '#ffffff' : n < at ? '#ffd21f' : '#ffffff55', background: n <= at ? '#ffd21f' : '#0b0614', color: n <= at ? '#0b0614' : '#ffffffaa' }}
          >
            {n}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Bæltet og holdet, der har det. Skifter det hånd, smækkes det på plads. */
function Holder({ team, small }: { team: Team | null; small?: boolean }) {
  if (small)
    return (
      <div className="flex min-w-0 items-center gap-5 rounded-full border-4 bg-black/70 py-1 pr-10 pl-5" style={{ borderColor: team?.color ?? '#ffffff55' }}>
        <Belt width={150} />
        <span className="max-w-[560px] truncate text-[38px]" style={{ color: team?.color ?? '#ffffffaa' }}>
          {team?.name ?? 'Ledigt bælte'}
        </span>
      </div>
    )
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={team?.id ?? 'ledigt'}
        className="relative flex flex-col items-center"
        initial={{ scale: 1.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 17 }}
      >
        {team && (
          <div className="rounded-3xl" style={{ boxShadow: `0 0 90px ${team.color}` }}>
            <TeamBadge team={team} size={260} />
          </div>
        )}
        <Belt width={team ? 560 : 820} style={{ marginTop: team ? -84 : 0 }} />
        <span className="mt-1 max-w-[1300px] shrink-0 truncate text-[56px] leading-[1.3]" style={{ color: team?.color ?? '#ffffff' }}>
          {team ? `${team.name} har bæltet` : 'Hvem tager bæltet?'}
        </span>
      </motion.div>
    </AnimatePresence>
  )
}

function Picture({ q }: { q: LiveQuestion }) {
  return (
    <>
      <div className="absolute inset-x-0 top-[146px] flex justify-center">
        <MediaView q={q} width={1400} height={690} />
      </div>
      <div className="absolute inset-x-0 bottom-[24px] text-center text-[56px] text-neon-yellow">
        HURTIGST FÅR {gain(q)} POINT{q.penalty ? <span className="text-[#ff4d6d]"> · FORKERT −{q.penalty}</span> : null}
      </div>
    </>
  )
}

function Answer({ q }: { q: LiveQuestion }) {
  const answer = q.answer || '—'
  return (
    <div className={`absolute inset-x-[90px] top-[140px] bottom-[40px] flex flex-col items-center text-center ${q.media ? 'justify-start gap-6' : 'justify-center'}`}>
      {q.media && <MediaView q={q} width={1100} height={isSoundOnly(q.media) ? 400 : 560} />}
      <motion.div
        className={`max-w-[1700px] rounded-3xl border-[6px] border-neon-yellow bg-black/90 shadow-[0_0_80px_#ffe14d88] ${q.media ? 'px-14 py-4' : 'px-20 py-14'}`}
        initial={{ opacity: 0, y: 60, scale: 0.7 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <div className="text-[30px] tracking-[0.4em] text-neon-yellow">SVAR</div>
        <div className="leading-tight text-balance text-white" style={{ fontSize: q.media ? (answer.length > 40 ? 50 : 76) : answer.length > 30 ? 96 : 140 }}>
          {answer}
        </div>
      </motion.div>
    </div>
  )
}

/** Efter hovedkampen: holdet løfter bæltet og får det ekstra point. */
function BeltWon({ team }: { team: Team }) {
  useEffect(() => playFx('ringklokke'), [])
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
      <motion.div className="text-[72px] leading-none neon-pink" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 15 }}>
        BÆLTET ER VUNDET!
      </motion.div>
      <motion.div className="mt-10 rounded-3xl" style={{ boxShadow: `0 0 130px 20px ${team.color}` }} initial={{ y: 400, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 130, damping: 13, delay: 0.2 }}>
        <TeamBadge team={team} size={360} />
      </motion.div>
      <motion.div className="z-10 -mt-[150px]" initial={{ y: -700, rotate: -18 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 190, damping: 15, delay: 0.7 }}>
        <Belt width={880} />
      </motion.div>
      <div className="mt-4 max-w-[1700px] truncate text-[90px] leading-tight" style={{ color: team.color }}>
        {team.name}
      </div>
      <div className="text-[60px] text-neon-yellow">+{BELT_POINTS} EKSTRA POINT</div>
      <Burst />
    </div>
  )
}
