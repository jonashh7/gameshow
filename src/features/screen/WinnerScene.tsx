import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { Burst } from './Burst'
import { Fireworks } from './Fireworks'
import { usePreview } from './preview'
import { TeamBadge } from './Scenes'

export const WINNER_SRC = `${import.meta.env.BASE_URL}audio/vinder.mp3`

/** Tider i sekunder i vindersangen, aflæst af lydbilledet. Ret dem her, hvis billede og lyd ikke følges. */
const CUE = {
  intro: [1.0, 1.95, 2.75, 3.5], // "Og vinderen" · "af Jonas'" · "store nytårsquiz" · "er…"
  dark: 3.9,
  reveal: 4.2, // musikken slår til
  remembered: [5.9, 6.6, 8.2], // "I huskede" · "2026" · "bedst"
  newYear: 9.6, // "Godt nytår!"
  drop: 10.45,
  end: 17,
}
const HITS = [CUE.reveal, CUE.remembered[0], CUE.newYear, CUE.drop]

/** Sangens position i sekunder. Uden lyd (preview eller blokeret) følger den uret. */
function useSongTime(startedAt: number, silent: boolean) {
  const [t, setT] = useState(() => (Date.now() - startedAt) / 1000)
  const [blocked, setBlocked] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    const offset = (Date.now() - startedAt) / 1000
    if (offset >= CUE.end) return
    let a: HTMLAudioElement | null = null
    if (!silent) {
      a = audio.current = new Audio(WINNER_SRC)
      a.currentTime = Math.max(0, offset)
      a.play().catch((e: DOMException) => {
        if (e.name === 'NotAllowedError') setBlocked(true)
      })
    }
    let raf = 0
    const frame = () => {
      const now = a && !a.paused ? a.currentTime : (Date.now() - startedAt) / 1000
      setT(Math.min(CUE.end, Math.round(now * 20) / 20))
      if (now < CUE.end) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      a?.pause()
    }
  }, [startedAt, silent])
  return { t, blocked }
}

/** Showets afslutning i takt med vindersangen. Bliver stående, til hosten skifter. */
export function WinnerScene({ startedAt, teams, events }: { startedAt: number; teams: Team[]; events: ScoreEvent[] }) {
  // Genindlæses skærmen senere, vises slutbilledet med det samme uden optakt og lyd.
  const preview = usePreview()
  const [late] = useState(() => Date.now() - startedAt > CUE.end * 1000)
  const { t, blocked } = useSongTime(startedAt, preview)
  const phase = late || t >= CUE.reveal ? 'reveal' : t >= CUE.dark ? 'dark' : 'roll'

  // Kamerarystelse på de tunge slag.
  const [scope, animate] = useAnimate()
  const hits = HITS.filter((h) => t >= h).length
  useEffect(() => {
    if (hits && !late && !preview && scope.current) void animate(scope.current, { x: [0, -22, 18, -10, 0], y: [0, 12, -10, 5, 0] }, { duration: 0.45 })
  }, [hits, late, preview, animate, scope])

  const rows = standings(teams, events)
  const winners = rows.filter((r) => r.rank === 1)
  const others = rows.filter((r) => r.rank > 1)
  const headline =
    late || t >= CUE.newYear ? 'Godt nytår!' : t >= CUE.remembered[0] ? 'remembered' : winners.length > 1 ? 'Uafgjort!' : 'Vinder!'

  return (
    <div className="absolute inset-0 bg-black">
      {phase !== 'dark' && (
        <div ref={scope} className="absolute inset-0">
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
                  animate={late || preview ? undefined : { opacity: [1, 0.55, 1] }}
                  transition={{ duration: 0.47, repeat: Infinity }}
                />
                {!preview && <Fireworks colors={winners.map((w) => w.team.color)} sound={false} />}
                <Winners winners={winners.map((w) => w.team)} score={winners[0]?.score ?? 0} headline={headline} words={CUE.remembered.filter((w) => t >= w).length} />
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
                {!late && !preview && t >= CUE.drop && <Burst />}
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
  const said = CUE.intro.filter((c) => time >= c).length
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
      <motion.div
        className="flex min-h-[260px] max-w-[1700px] flex-wrap content-center justify-center gap-x-10 text-center font-retro text-[96px] leading-tight font-black neon-cyan"
        initial={{ scale: 0.85 }}
        animate={{ scale: 1.1 }}
        transition={{ duration: CUE.dark, ease: 'easeIn' }}
      >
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

function Winners({ winners, score, headline, words }: { winners: Team[]; score: number; headline: string; words: number }) {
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
          <span className="text-[116px] neon-pink">{headline}</span>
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
