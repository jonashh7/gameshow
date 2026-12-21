import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { IntroCues } from '../../core/introCues'
import type { Team } from '../../core/types'

export const INTRO_SRC = '/audio/intro.mp3'
export const INTRO_LENGTH = 24

// Stikordene (CUES) ligger i core/introCues.ts og kan tappes ind fra kontrolpanelet.

type Props = { startedAt: number; title: string; subtitle: string; teams: Team[]; cues: IntroCues }

/** Animeret intro synkroniseret med introsangen. Tiden styres af lydens position. */
export function IntroScene({ startedAt, title, subtitle, teams, cues: CUES }: Props) {
  const STABS = [CUES.hook1, CUES.hook2, CUES.w1, CUES.w3, CUES.go]
  const FLASHES = [CUES.hook1, CUES.hook2, CUES.w3, CUES.go]
  const titleBack = CUES.w4 + 0.7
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
      setT(Math.round((audioT ?? clockT) * 40) / 40)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      a.pause()
    }
  }, [startedAt])

  // Kamera-ryst og titel-puls på hvert synth-stab.
  const [scope, animate] = useAnimate()
  const stabCount = STABS.filter((h) => t >= h).length
  useEffect(() => {
    if (stabCount > 0 && scope.current) void animate(scope.current, { x: [0, -16, 13, -8, 5, 0], y: [0, 10, -11, 6, -3, 0] }, { duration: 0.45 })
  }, [stabCount, animate, scope])

  const between = (a: number, b: number) => t >= a && t < b
  const done = t >= INTRO_LENGTH
  const inDrop = between(CUES.drop, titleBack)
  const silence = between(CUES.drop, CUES.w1)
  const counts = [CUES.c1, CUES.c2, CUES.c3]
  const countIndex = counts.filter((c) => t >= c).length
  const showTitle = between(CUES.hook1, CUES.drop) || between(titleBack, CUES.ready)
  const buildProgress = Math.min(1, Math.max(0, (t - CUES.build) / (CUES.hook1 - CUES.build)))
  const fast = showTitle && t < CUES.end

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <audio ref={audioRef} src={INTRO_SRC} preload="auto" />

      <div ref={scope} className="absolute inset-0" style={{ transform: buildProgress > 0 && buildProgress < 1 ? `scale(${1 + buildProgress * 0.06})` : undefined }}>
        <motion.div className="synth-bg" animate={{ opacity: t < CUES.starting ? 0.25 : inDrop ? 0.3 : 1 }} transition={{ duration: 0.8 }}>
          <Stars />
          <motion.div
            className="synth-sun"
            initial={{ y: 520, opacity: 0 }}
            animate={t >= CUES.build ? { y: 0, opacity: 0.9 } : { y: 520, opacity: 0 }}
            transition={{ duration: CUES.hook1 - CUES.build, ease: 'easeOut' }}
          />
          <motion.div
            className="synth-grid"
            style={{ animationDuration: fast ? '0.4s' : '1.6s' }}
            animate={{ opacity: t < CUES.starting ? 0 : 1 }}
            transition={{ duration: 1 }}
          />
        </motion.div>

        {/* Spotlights under "Mine damer og herrer" */}
        {t < CUES.hook1 && <Spotlights />}
        {(between(CUES.hook1, CUES.drop) || t >= CUES.w1) && <Lasers />}

        {/* Speaker-tekst */}
        <AnimatePresence>
          {between(CUES.ladies, CUES.starting) && (
            <Announcer key="ladies" text="Mine damer og herrer..." />
          )}
          {between(CUES.starting, CUES.build) && <Announcer key="starting" text="nu starter..." />}
        </AnimatePresence>

        {/* Build: trommehvirvel-streger der bliver tættere */}
        {between(CUES.build, CUES.hook1) && <BuildStrobe progress={buildProgress} />}

        {/* Hook: titlen */}
        <AnimatePresence>
          {showTitle && (
            <motion.div
              key={t >= titleBack ? 'title-2' : 'title-1'}
              className="absolute inset-x-[100px] top-[110px] flex flex-col items-center gap-8 text-center"
              initial={{ scale: 3.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.85, filter: 'blur(8px)', transition: { duration: 0.2 } }}
              transition={{ scale: { duration: 0.45, ease: 'easeOut' }, opacity: { duration: 0.2 } }}
            >
              <div className="font-retro text-[44px] font-black tracking-[0.5em] neon-cyan">GAMESHOW</div>
              <motion.div key={stabCount} initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 0.35 }}>
                <TitleText title={title} />
              </motion.div>
              <AnimatePresence>
                {t >= titleBack + 0.4 && subtitle && (
                  <motion.div
                    className="font-retro text-[60px] font-bold italic neon-cyan"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                  >
                    {subtitle}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Aftenens hold */}
        <AnimatePresence>
          {between(CUES.hook2 + 1.5, CUES.drop) && teams.length > 0 && (
            <motion.div
              className="absolute inset-x-0 bottom-[80px] flex flex-col items-center gap-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: 60, transition: { duration: 0.2 } }}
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
                    transition={{ type: 'spring', stiffness: 160, damping: 13, delay: 0.3 + i * 0.4 }}
                  >
                    {team.name}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drop: "Hvem husker 2026 bedst?" ord for ord */}
        {inDrop && <DropWords t={t} at={[CUES.w1, CUES.w2, CUES.w3, CUES.w4]} />}

        {t >= CUES.w3 && t < CUES.ready && <Burst key="burst" />}

        {/* "Er vi klar... 1 2 3 Go!" */}
        <AnimatePresence>
          {between(CUES.ready, CUES.c1) && (
            <motion.div
              key="ready"
              className="absolute inset-0 flex items-center justify-center bg-black/55"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              <div className="font-retro text-[150px] font-black neon-cyan">ER VI KLAR?</div>
            </motion.div>
          )}
          {between(CUES.c1, CUES.go) && (
            <motion.div
              key={`count-${countIndex}`}
              className="absolute inset-0 flex items-center justify-center bg-black/55"
              initial={{ opacity: 0, scale: 2.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.05 } }}
              transition={{ duration: 0.15 }}
            >
              <div className="font-retro text-[380px] font-black text-neon-yellow" style={{ textShadow: '0 0 40px #ffe14d, 0 0 90px #ff8a3d' }}>
                {countIndex}
              </div>
            </motion.div>
          )}
          {between(CUES.go, CUES.end) && (
            <motion.div
              key="go"
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 3, transition: { duration: 0.4 } }}
              transition={{ type: 'spring', stiffness: 260, damping: 12 }}
            >
              <div className="font-display text-[360px] neon-pink">GO!</div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {t >= CUES.end && (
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

      {/* Ét slags stilhed før droppet: helt sort */}
      {silence && <div className="pointer-events-none absolute inset-0 bg-black" />}

      {/* Hvidt blitz ved de store slag */}
      {FLASHES.map((h) => (
        <div
          key={h}
          className="pointer-events-none absolute inset-0 bg-white"
          style={{ opacity: t >= h && t < h + 0.4 ? 1 - (t - h) / 0.4 : 0 }}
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

function Announcer({ text }: { text: string }) {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center"
      initial={{ opacity: 0, letterSpacing: '0.6em', filter: 'blur(10px)' }}
      animate={{ opacity: 1, letterSpacing: '0.12em', filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -40, filter: 'blur(6px)', transition: { duration: 0.3 } }}
      transition={{ duration: 0.9, ease: 'easeOut' }}
    >
      <div className="font-retro text-[110px] font-bold text-white" style={{ textShadow: '0 0 30px #a855f7, 0 0 70px #a855f7' }}>
        {text}
      </div>
    </motion.div>
  )
}

function BuildStrobe({ progress }: { progress: number }) {
  const lines = 6 + Math.floor(progress * 18)
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-6">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="h-[3px] w-full"
          style={{
            background: i % 2 ? '#00f0ff' : '#ff2bd6',
            opacity: 0.15 + progress * 0.6,
            boxShadow: `0 0 18px ${i % 2 ? '#00f0ff' : '#ff2bd6'}`,
            transform: `scaleX(${0.2 + progress * 0.8})`,
          }}
        />
      ))}
      <div className="absolute inset-0 bg-white" style={{ opacity: progress * 0.25 }} />
    </div>
  )
}

function DropWords({ t, at }: { t: number; at: number[] }) {
  const shown = at.filter((w) => t >= w).length
  const word = (i: number, text: string, cls: string) =>
    shown > i && (
      <motion.span
        key={text}
        className={`font-display leading-none ${cls}`}
        initial={{ scale: 1.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16 }}
      >
        {text}
      </motion.span>
    )
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 text-center">
      <div className="flex gap-12">
        {word(0, 'Hvem', 'text-[140px] neon-pink')}
        {word(1, 'husker', 'text-[140px] neon-pink')}
      </div>
      {word(2, '2026', 'text-[250px] neon-cyan')}
      {word(3, 'bedst?', 'text-[140px] neon-pink')}
    </div>
  )
}

/** To spotlights der fejer hen over mørket. */
function Spotlights() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {[
        { left: '20%', from: -25, to: 20, d: 3.2 },
        { left: '80%', from: 25, to: -20, d: 2.8 },
      ].map((s, i) => (
        <motion.div
          key={i}
          className="absolute top-0 h-[1300px] w-[420px] origin-top -translate-x-1/2"
          style={{ left: s.left, background: 'linear-gradient(to bottom, rgba(255,255,255,0.28), transparent 80%)', clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)' }}
          animate={{ rotate: [s.from, s.to, s.from] }}
          transition={{ duration: s.d, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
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
