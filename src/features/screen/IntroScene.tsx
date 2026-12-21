import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Team } from '../../core/types'

export const INTRO_SRC = '/audio/intro.mp3'
export const INTRO_LENGTH = 24

/**
 * Tidslinje (sekunder) lagt efter sangens lydstyrke: blødt intro, slag ved 1,5,
 * opbygning, stort slag ved 5, break ved 15,5, slag ved 17,75 og fade ud fra 22.
 */
const T = { flash1: 1.5, build: 3.75, slam: 5, subtitle: 8.5, teams: 10.5, breakStart: 15.5, drop: 17.75, outro: 22 }
const HITS = [T.flash1, T.slam, T.drop]

type Props = { startedAt: number; title: string; subtitle: string; teams: Team[] }

/** Animeret intro synkroniseret med introsangen. Tiden styres af lydens position. */
export function IntroScene({ startedAt, title, subtitle, teams }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [t, setT] = useState(() => Math.max(0, (Date.now() - startedAt) / 1000))
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const offset = (Date.now() - startedAt) / 1000
    if (offset < INTRO_LENGTH) {
      a.currentTime = Math.max(0, offset)
      a.play().catch((e: DOMException) => {
        // AbortError = afspilningen blev afbrudt (f.eks. ny intro); kun NotAllowedError betyder blokeret lyd.
        if (e.name === 'NotAllowedError') setBlocked(true)
      })
    }
    // Tiden følger lyden; hvis lyden er blokeret, følger den uret.
    let raf = 0
    const tick = () => {
      const audioT = a.paused || a.ended ? null : a.currentTime
      const clockT = (Date.now() - startedAt) / 1000
      setT(Math.round((audioT ?? clockT) * 20) / 20)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      a.pause()
    }
  }, [startedAt])

  // Kamera-ryst ved hvert stort slag.
  const [scope, animate] = useAnimate()
  const hitCount = HITS.filter((h) => t >= h).length
  useEffect(() => {
    if (hitCount > 0 && scope.current) void animate(scope.current, { x: [0, -14, 12, -8, 5, 0], y: [0, 9, -10, 6, -3, 0] }, { duration: 0.45 })
  }, [hitCount, animate, scope])

  const done = t >= INTRO_LENGTH
  const phase = {
    stars: t >= 0,
    neonYear: t >= T.flash1 && t < T.slam,
    sunUp: t >= T.build,
    title: t >= T.slam,
    subtitle: t >= T.subtitle && (t < T.breakStart || t >= T.drop),
    teams: t >= T.teams && t < T.breakStart,
    breakdown: t >= T.breakStart && t < T.drop,
    party: t >= T.drop,
    lasers: (t >= T.slam && t < T.breakStart) || t >= T.drop,
  }
  const fast = t >= T.slam && !phase.breakdown && t < T.outro

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <audio ref={audioRef} src={INTRO_SRC} preload="auto" />

      <div ref={scope} className="absolute inset-0">
        <motion.div className="synth-bg" animate={{ opacity: t < 0.8 ? 0 : phase.breakdown ? 0.35 : 1 }} transition={{ duration: 1.2 }}>
          <Stars />
          <motion.div
            className="synth-sun"
            initial={{ y: 520, opacity: 0 }}
            animate={phase.sunUp ? { y: 0, opacity: 0.9 } : { y: 520, opacity: 0 }}
            transition={{ duration: 1.3, ease: 'easeOut' }}
          />
          <div className="synth-grid" style={{ animationDuration: fast ? '0.45s' : '1.6s' }} />
        </motion.div>

        {phase.lasers && <Lasers />}

        {/* NYTÅR 2026 tændes som et neonskilt */}
        <AnimatePresence>
          {phase.neonYear && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.2, 1, 0.5, 1] }}
              exit={{ opacity: 0, scale: 1.6, filter: 'blur(12px)', transition: { duration: 0.25 } }}
              transition={{ duration: 0.9 }}
            >
              <div className="font-retro text-[150px] font-black tracking-[0.25em] neon-cyan">NYTÅR 2026</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Titlen slår ind */}
        <AnimatePresence>
          {phase.title && !phase.breakdown && (
            <motion.div
              className="absolute inset-x-[100px] top-[120px] flex flex-col items-center gap-8 text-center"
              initial={{ scale: 3.2, opacity: 0 }}
              animate={{ scale: done ? 1 : [1, 1.025, 1], opacity: 1 }}
              exit={{ opacity: 0, scale: 0.85, filter: 'blur(8px)' }}
              transition={{ scale: done ? { duration: 0.6 } : { duration: 0.5, ease: 'easeOut' }, opacity: { duration: 0.25 } }}
            >
              <div className="font-retro text-[44px] font-black tracking-[0.5em] neon-cyan">GAMESHOW</div>
              <TitleText title={title} />
              <AnimatePresence>
                {phase.subtitle && subtitle && (
                  <motion.div
                    className="font-retro text-[60px] font-bold italic neon-cyan"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7 }}
                  >
                    {subtitle}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Aftenens hold glider forbi */}
        <AnimatePresence>
          {phase.teams && teams.length > 0 && (
            <motion.div
              className="absolute inset-x-0 bottom-[90px] flex flex-col items-center gap-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: 60 }}
            >
              <div className="font-retro text-[30px] tracking-[0.5em] text-white/70">AFTENENS HOLD</div>
              <div className="flex gap-8">
                {teams.map((team, i) => (
                  <motion.div
                    key={team.id}
                    className="rounded-2xl border-4 bg-black/70 px-10 py-4 font-retro text-[52px] font-black"
                    style={{ borderColor: team.color, color: team.color, boxShadow: `0 0 40px ${team.color}` }}
                    initial={{ opacity: 0, y: 120, rotate: i % 2 ? 8 : -8 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 160, damping: 13, delay: 0.5 + i * 0.45 }}
                  >
                    {team.name}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Break: spørgsmålet hænger i luften */}
        <AnimatePresence>
          {phase.breakdown && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center px-[120px] text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 2.2 }}
              transition={{ duration: 0.35 }}
            >
              <TypeOn text={subtitle || title} start={T.breakStart} t={t} />
            </motion.div>
          )}
        </AnimatePresence>

        {phase.party && !done && <Burst key="burst" />}

        <AnimatePresence>
          {t >= T.drop + 1 && (
            <motion.div
              className="absolute inset-x-0 bottom-[80px] text-center font-retro text-[64px] font-black tracking-[0.2em] text-neon-yellow"
              style={{ textShadow: '0 0 20px #ffe14d, 0 0 50px #ff8a3d' }}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={done ? { opacity: [0.5, 1, 0.5], scale: 1 } : { opacity: 1, scale: 1 }}
              transition={done ? { duration: 2.4, repeat: Infinity } : { type: 'spring', stiffness: 200, damping: 12 }}
            >
              LAD SHOWET BEGYNDE!
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hvidt blitz ved slagene */}
      {HITS.map((h) => (
        <motion.div
          key={h}
          className="pointer-events-none absolute inset-0 bg-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: t >= h && t < h + 0.5 ? 1 - (t - h) * 2 : 0 }}
          transition={{ duration: 0.05 }}
        />
      ))}

      {blocked && (
        <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">
          Lyd blokeret: klik på skærmen før du går live
        </div>
      )}
    </div>
  )
}

function TitleText({ title }: { title: string }) {
  const perLine = Math.max(8, Math.ceil(title.length / (title.length > 14 ? 2 : 1)))
  const size = Math.min(150, Math.floor(1700 / (perLine * 0.9)))
  return (
    <motion.h1
      className="font-display leading-[1.1] neon-pink"
      style={{ fontSize: size }}
      animate={{ opacity: [1, 0.85, 1, 0.95, 1] }}
      transition={{ duration: 2.2, repeat: Infinity }}
    >
      {title}
    </motion.h1>
  )
}

/** Teksten skrives bogstav for bogstav. */
function TypeOn({ text, start, t }: { text: string; start: number; t: number }) {
  const n = Math.min(text.length, Math.floor((t - start) * 14))
  return (
    <div className="font-display text-[130px] leading-tight neon-pink">
      {text.slice(0, n)}
      <span className="animate-pulse text-neon-cyan">▌</span>
    </div>
  )
}

function Stars() {
  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        x: (i * 137.5) % 100,
        y: ((i * 61.8) % 55) + 1,
        s: 1 + (i % 3),
        d: 1.5 + (i % 7) * 0.4,
      })),
    [],
  )
  return (
    <div className="absolute inset-0">
      {stars.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s * 2, height: s.s * 2 }}
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: s.d, repeat: Infinity, delay: (i % 10) * 0.2 }}
        />
      ))}
    </div>
  )
}

/** Fire lasere der fejer fra bunden. */
function Lasers() {
  const beams = [
    { left: '8%', color: '#ff2bd6', from: -35, to: 25, d: 2.2 },
    { left: '30%', color: '#00f0ff', from: 30, to: -20, d: 2.6 },
    { left: '70%', color: '#00f0ff', from: -25, to: 30, d: 2.4 },
    { left: '92%', color: '#ff2bd6', from: 35, to: -25, d: 2.0 },
  ]
  return (
    <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} exit={{ opacity: 0 }}>
      {beams.map((b, i) => (
        <motion.div
          key={i}
          className="absolute bottom-0 h-[1400px] w-[10px] origin-bottom"
          style={{ left: b.left, background: `linear-gradient(to top, ${b.color}, transparent)`, boxShadow: `0 0 30px ${b.color}`, mixBlendMode: 'screen' }}
          animate={{ rotate: [b.from, b.to, b.from] }}
          transition={{ duration: b.d, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </motion.div>
  )
}

/** Neon-konfetti der eksploderer fra midten. */
function Burst() {
  const parts = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => {
        const angle = (i / 110) * Math.PI * 2 + (i % 5) * 0.13
        const dist = 450 + ((i * 97) % 600)
        const colors = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
        return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7, c: colors[i % 5], r: (i * 47) % 360, w: 10 + (i % 4) * 6 }
      }),
    [],
  )
  return (
    <div className="pointer-events-none absolute top-1/2 left-1/2">
      {parts.map((p, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ width: p.w, height: p.w * 0.45, background: p.c, boxShadow: `0 0 12px ${p.c}` }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: [p.y, p.y + 500], opacity: [1, 1, 0], rotate: p.r * 4 }}
          transition={{ duration: 3.6, ease: 'easeOut', delay: (i % 10) * 0.03 }}
        />
      ))}
    </div>
  )
}
