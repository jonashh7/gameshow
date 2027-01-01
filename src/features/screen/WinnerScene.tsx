import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useEffect, useState } from 'react'
import { WINNER_SECONDS } from '../../core/music'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { Belt } from './Belt'
import { Burst } from './Burst'
import { Fireworks } from './Fireworks'
import { TeamBadge } from './Scenes'
import { useSongTime } from './useSongTime'

export const WINNER_SRC = `${import.meta.env.BASE_URL}audio/vinder-optakt.mp3`

/** Tider i sekunder i vindersangen med lang optakt (scripts/extend-winner-song.py). Ret dem her, hvis billede og lyd ikke følges. */
const CUE = {
  lead: [0.1, 3.7], // optakten: "Alle spørgsmål er stillet" · "Alle point er talt"
  intro: [8.5, 9.45, 10.25, 11.0], // "Og vinderen" · "af Jonas'" · "store nytårsquiz" · "er…"
  dark: 11.4,
  reveal: 11.7, // musikken slår til
  remembered: [13.4, 14.1, 15.7], // "I huskede" · "2026" · "bedst"
  newYear: 17.1, // "Godt nytår!"
  drop: 17.95,
  end: WINNER_SECONDS,
}
const HITS = [CUE.reveal, CUE.remembered[0], CUE.newYear, CUE.drop]

/** Showets afslutning i takt med vindersangen. Bliver stående, til hosten skifter. */
export function WinnerScene({ startedAt, teams, events, endText, belt = false }: { startedAt: number; teams: Team[]; events: ScoreEvent[]; endText: string; /** Body Slam-udgaven: vinderne får mesterbæltet på. */ belt?: boolean }) {
  // Genindlæses skærmen senere, vises slutbilledet med det samme uden optakt og lyd.
  const [late] = useState(() => Date.now() - startedAt > CUE.end * 1000)
  const { t, blocked } = useSongTime(WINNER_SRC, startedAt, CUE.end)
  const phase = late || t >= CUE.reveal ? 'reveal' : t >= CUE.dark ? 'dark' : 'roll'

  // Kamerarystelse på de tunge slag.
  const [scope, animate] = useAnimate()
  const hits = HITS.filter((h) => t >= h).length
  useEffect(() => {
    if (hits && !late && scope.current) void animate(scope.current, { x: [0, -22, 18, -10, 0], y: [0, 12, -10, 5, 0] }, { duration: 0.45 })
  }, [hits, late, animate, scope])

  const rows = standings(teams, events)
  const winners = rows.filter((r) => r.rank === 1)
  const others = rows.filter((r) => r.rank > 1)
  const headline =
    late || t >= CUE.newYear ? endText
    : t >= CUE.remembered[0] ? 'remembered'
    : winners.length > 1 ? 'Uafgjort!' : 'Vinder!'

  return (
    <div className="absolute inset-0 bg-black">
      {phase !== 'dark' && (
        <div ref={scope} className="absolute inset-0 will-change-transform">
          <div className="synth-bg">
            <div className="synth-grid opacity-40" />
          </div>
          <AnimatePresence>
            {phase === 'roll' ? (
              <Suspense key="roll" teams={teams} t={t} />
            ) : (
              <motion.div key="reveal" className="absolute inset-0" initial={{ opacity: 1 }}>
                <motion.div
                  className="absolute inset-0"
                  style={{ background: `radial-gradient(circle at 50% 45%, ${winners[0]?.team.color ?? '#ff2bd6'}77, transparent 65%)` }}
                  animate={late ? undefined : { opacity: [1, 0.55, 1] }}
                  transition={{ duration: 0.47, repeat: Infinity }}
                />
                <Fireworks colors={winners.map((w) => w.team.color)} sound={false} />
                <Winners winners={winners.map((w) => w.team)} score={winners[0]?.score ?? 0} headline={headline} words={CUE.remembered.filter((w) => t >= w).length} belt={belt} />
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
                {!late && t >= CUE.drop && <Burst />}
                <motion.div className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: late ? 0 : 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {blocked && (
        <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">Lyd blokeret: klik på skærmen</div>
      )}
    </div>
  )
}

/** Spotlyset hopper mellem holdene i vilkårlig rækkefølge, hurtigere og hurtigere. */
function Suspense({ teams, t: time }: { teams: Team[]; t: number }) {
  const lead = time < CUE.intro[0] ? CUE.lead.filter((c) => time >= c).length : 0
  const said = CUE.intro.filter((c) => time >= c).length
  const [lit, setLit] = useState(0)
  const n = teams.length
  useEffect(() => {
    if (n < 2) return
    let wait = 520
    let timer = setTimeout(function hop() {
      setLit((i) => (i + 1 + Math.floor(Math.random() * (n - 1))) % n)
      wait = Math.max(90, wait * 0.945) // topfart lige før navnet bliver sagt
      timer = setTimeout(hop, wait)
    }, wait)
    return () => clearTimeout(timer)
  }, [n])
  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const size = n <= 2 ? 380 : n <= 4 ? 300 : 210
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-20" exit={{ opacity: 0, transition: { duration: 0 } }}>
      <motion.div
        className="flex min-h-[260px] max-w-[1700px] flex-wrap content-center justify-center gap-x-10 text-center font-retro text-[96px] leading-tight font-black neon-cyan"
        initial={{ scale: 0.85 }}
        animate={{ scale: 1.1 }}
        transition={{ duration: CUE.dark, ease: 'easeIn' }}
      >
        {lead > 0 && (
          <motion.span key={`lead-${lead}`} className="neon-pink" initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
            {['ALLE SPØRGSMÅL ER STILLET', 'ALLE POINT ER TALT'][lead - 1]}
          </motion.span>
        )}
        {['OG VINDEREN', 'AF JONAS’', 'STORE NYTÅRSQUIZ', 'ER…'].slice(0, said).map((w) => (
          <motion.span key={w} initial={{ opacity: 0, scale: 1.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}>
            {w}
          </motion.span>
        ))}
      </motion.div>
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

function Winners({ winners, score, headline, words, belt }: { winners: Team[]; score: number; headline: string; words: number; belt: boolean }) {
  const n = winners.length
  const size = n === 1 ? 420 : n === 2 ? 360 : n <= 4 ? 270 : 170
  const width = n === 1 ? 1600 : Math.floor(1700 / Math.min(n, 4)) - 40
  return (
    <div className="absolute inset-x-[80px] top-[45px] bottom-[110px] flex flex-col items-center justify-center gap-7 text-center">
      <motion.div
        key={headline}
        className="flex h-[130px] items-center justify-center gap-10 font-display leading-none whitespace-nowrap"
        style={{ marginBottom: size * 0.17 }} // plads til kronen
        initial={{ scale: 2.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 14 }}
      >
        {headline === 'remembered' ? (
          ['I huskede', '2026', 'bedst!'].map((w, i) => (
            <span key={w} className={i === 1 ? 'text-[120px] neon-cyan' : 'text-[90px] neon-pink'} style={{ visibility: i < words ? 'visible' : 'hidden' }}>
              {w}
            </span>
          ))
        ) : (
          <span className="neon-pink" style={{ fontSize: Math.min(116, Math.floor(1900 / headline.length)) }}>
            {headline}
          </span>
        )}
      </motion.div>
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
              {belt && (
                <motion.div className="absolute bottom-[-0.14em] left-1/2" style={{ fontSize: size, x: '-50%' }} initial={{ y: -900, rotate: -20 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 14, delay: 0.9 + i * 0.25 }}>
                  <Belt width={size * 1.25} className="max-w-none" />
                </motion.div>
              )}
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
