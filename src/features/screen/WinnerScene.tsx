import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { Fireworks } from './Fireworks'
import { usePreview } from './preview'
import { TeamBadge } from './Scenes'
import { drumroll, victory } from './sound'

const ROLL_MS = 5500
/** Et øjebliks mørke og stilhed, før vinderen vises. */
const REVEAL_MS = ROLL_MS + 700

type Phase = 'roll' | 'dark' | 'reveal'

/** Showets afslutning: trommehvirvel, afsløring af vinderen og fyrværkeri. Bliver stående, til hosten skifter. */
export function WinnerScene({ startedAt, teams, events }: { startedAt: number; teams: Team[]; events: ScoreEvent[] }) {
  // Genindlæses skærmen senere, vises vinderen med det samme uden optakt og lyd.
  const preview = usePreview()
  const [late] = useState(() => Date.now() - startedAt > 20_000)
  const [phase, setPhase] = useState<Phase>(late ? 'reveal' : 'roll')

  useEffect(() => {
    if (late) return
    let stop = drumroll(ROLL_MS / 1000)
    const timers = [
      setTimeout(() => setPhase('dark'), ROLL_MS),
      setTimeout(() => {
        setPhase('reveal')
        stop = victory()
      }, REVEAL_MS),
    ]
    return () => {
      timers.forEach(clearTimeout)
      stop()
    }
  }, [late])

  const rows = standings(teams, events)
  const winners = rows.filter((r) => r.rank === 1)
  const others = rows.filter((r) => r.rank > 1)

  if (phase === 'dark') return <div className="absolute inset-0 bg-black" />
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid opacity-40" />
      </div>
      <AnimatePresence>
        {phase === 'roll' ? (
          <Suspense key="roll" teams={teams} />
        ) : (
          <motion.div key="reveal" className="absolute inset-0" initial={{ opacity: 1 }}>
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(circle at 50% 45%, ${winners[0]?.team.color ?? '#ff2bd6'}77, transparent 65%)` }}
            />
            {!preview && <Fireworks colors={winners.map((w) => w.team.color)} sound={!late} />}
            <Winners winners={winners.map((w) => w.team)} score={winners[0]?.score ?? 0} />
            {others.length > 0 && (
              <motion.div
                className="absolute inset-x-[80px] bottom-[45px] flex flex-wrap items-center justify-center gap-x-14 gap-y-3 font-retro text-[36px] font-bold"
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2.6, duration: 0.6 }}
              >
                {others.map((r) => (
                  <span key={r.team.id} style={{ color: r.team.color, textShadow: '0 0 10px #000, 0 0 10px #000' }}>
                    {r.rank}. {r.team.name} · {r.score} point
                  </span>
                ))}
              </motion.div>
            )}
            <motion.div className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Spotlyset hopper mellem holdene i vilkårlig rækkefølge, hurtigere og hurtigere. */
function Suspense({ teams }: { teams: Team[] }) {
  const [lit, setLit] = useState(0)
  const n = teams.length
  useEffect(() => {
    if (n < 2) return
    let wait = 520
    let timer = setTimeout(function hop() {
      setLit((i) => (i + 1 + Math.floor(Math.random() * (n - 1))) % n)
      wait = Math.max(90, wait * 0.88)
      timer = setTimeout(hop, wait)
    }, wait)
    return () => clearTimeout(timer)
  }, [n])
  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const size = n <= 2 ? 380 : n <= 4 ? 300 : 210
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-20" exit={{ opacity: 0, transition: { duration: 0 } }}>
      <motion.h1
        className="font-retro text-[104px] leading-none font-black neon-cyan"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1.12 }}
        transition={{ opacity: { duration: 0.5 }, scale: { duration: ROLL_MS / 1000, ease: 'linear' } }}
      >
        OG VINDEREN ER…
      </motion.h1>
      <div className="flex max-w-[1760px] flex-wrap justify-center gap-x-24 gap-y-10">
        {sorted.map((t, i) => {
          const on = n < 2 || i === lit
          return (
            <div
              key={t.id}
              className="rounded-3xl"
              style={{ opacity: on ? 1 : 0.25, transform: `scale(${on ? 1.12 : 0.95})`, boxShadow: on ? `0 0 110px 20px ${t.color}` : 'none', transition: 'all 90ms' }}
            >
              <TeamBadge team={t} size={size} />
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

function Winners({ winners, score }: { winners: Team[]; score: number }) {
  const n = winners.length
  const tie = n > 1
  const size = n === 1 ? 420 : n === 2 ? 360 : n <= 4 ? 270 : 170
  const width = n === 1 ? 1600 : Math.floor(1700 / Math.min(n, 4)) - 40
  return (
    <div className="absolute inset-x-[80px] top-[45px] bottom-[110px] flex flex-col items-center justify-center gap-7 text-center">
      <motion.h1
        className="font-display text-[116px] leading-none neon-pink"
        style={{ marginBottom: size * 0.17 }} // plads til kronen
        initial={{ y: -300 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 140, damping: 12, delay: 0.9 }}
      >
        {tie ? 'Uafgjort!' : 'Vinder!'}
      </motion.h1>
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
        {winners.map((t, i) => (
          <motion.div
            key={t.id}
            className="flex flex-col items-center gap-6"
            style={{ width }}
            initial={{ scale: 0, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 150, damping: 10, delay: i * 0.25 }}
          >
            <motion.div
              className="relative rounded-3xl"
              animate={{ boxShadow: [`0 0 60px 10px ${t.color}`, `0 0 150px 35px ${t.color}`, `0 0 60px 10px ${t.color}`] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            >
              <TeamBadge team={t} size={size} />
              <div className="absolute -top-[0.62em] left-1/2 -translate-x-1/2 leading-none" style={{ fontSize: size * 0.28 }}>
                👑
              </div>
            </motion.div>
            <div
              className="max-w-full truncate font-retro leading-tight font-black text-white"
              // Orbitron er ca. 0,85 em bred pr. tegn.
              style={{ fontSize: Math.max(28, Math.min(n === 1 ? 110 : 64, Math.floor(width / (t.name.length * 0.85)))), textShadow: `0 0 14px ${t.color}, 0 0 44px ${t.color}` }}
            >
              {t.name}
            </div>
          </motion.div>
        ))}
      </div>
      <motion.div
        className="font-retro text-[64px] leading-none font-black text-neon-yellow"
        style={{ textShadow: '0 0 20px #ff8a3d, 0 0 8px #000' }}
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 1.5 }}
      >
        {score} POINT
      </motion.div>
    </div>
  )
}
