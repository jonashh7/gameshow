import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useEffect, useState } from 'react'
import { Burst } from './Burst'
import { Cassette } from './Cassette'
import { useSongTime } from './useSongTime'

export const MIXTAPE_SRC = `${import.meta.env.BASE_URL}audio/mixtape.mp3`

/** Tider i sekunder i mixtape-sangen, aflæst af lydbilledet. Ret dem her, hvis billede og lyd ikke følges. */
const CUE = {
  ask: [1.9, 2.55, 3.15, 4.05], // "Kan I huske" · "de sange" · "vi alle sammen" · "hørte?"
  rewind: 4.8,
  now: [5.9, 6.6, 7.6], // "Nu er det blevet" · "tid til" · "mixtape"
  title: [8.6, 10.3], // "Mixtape" · "2026"
  boom: 12.05,
  end: 15.1,
}
const ASK = ['Kan I huske', 'de sange,', 'vi alle sammen', 'hørte?']
const NOW = ['Nu er det blevet', 'tid til', 'MIXTAPE!']
const HITS = [CUE.rewind, CUE.now[2], CUE.title[0], CUE.title[1], CUE.boom]
const BARS = 32

export function MixtapeIntro({ startedAt, number, subtitle }: { startedAt: number; number: number; subtitle: string }) {
  // Genindlæses skærmen senere, vises slutbilledet med det samme uden lyd.
  const [late] = useState(() => Date.now() - startedAt > CUE.end * 1000)
  const song = useSongTime(MIXTAPE_SRC, startedAt, CUE.end)
  const t = late ? CUE.end : song.t
  const phase = t >= CUE.title[0] ? 'title' : t >= CUE.now[0] ? 'now' : t >= CUE.rewind ? 'rewind' : 'ask'

  const [scope, animate] = useAnimate()
  const hits = HITS.filter((h) => t >= h).length
  useEffect(() => {
    if (hits && !late) void animate(scope.current, { x: [0, -20, 16, -8, 0], y: [0, 10, -9, 4, 0] }, { duration: 0.4 })
  }, [hits, late, animate, scope])

  const said = (cues: number[]) => cues.filter((c) => t >= c).length
  return (
    <motion.div className="absolute inset-0 overflow-hidden bg-black" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div ref={scope} className="absolute inset-0 will-change-transform">
        <div className="synth-bg">
          <div className="synth-grid opacity-40" />
        </div>

        {/* Lydsøjler i bunden, der kører, mens sangen spiller */}
        {t >= CUE.ask[0] && (
          <div className="absolute inset-x-[60px] bottom-0 flex h-[300px] gap-3 overflow-hidden opacity-60">
            {Array.from({ length: BARS }, (_, i) => (
              <motion.div
                key={i}
                className="h-full flex-1 rounded-t-xl will-change-transform"
                style={{ background: i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#ff2bd6' : '#a855f7' }}
                initial={{ y: 270 }}
                // Søjlerne skydes op og ned i stedet for at skifte højde, så siden ikke skal sættes op igen i hvert billede.
                animate={{ y: t < CUE.end ? [270, 230 - ((i * 53) % 200), 250, 200 - ((i * 31) % 190), 270] : 260 }}
                transition={t < CUE.end ? { duration: 0.86 + (i % 5) * 0.11, repeat: Infinity } : { duration: 0.6 }}
              />
            ))}
          </div>
        )}

        {/* Kassetten kommer ind, rykker til side for spørgsmålet og ender over titlen */}
        <motion.div
          className="absolute left-1/2 w-[860px] will-change-transform"
          style={{ x: '-50%' }}
          initial={late ? false : { top: 1100, rotate: -14, scale: 0.8 }}
          animate={
            phase === 'ask'
              ? { top: 90, rotate: -3, scale: 0.9 }
              : phase === 'rewind'
                ? { top: 230, rotate: [-3, 4, -4, 3], scale: 1.15 }
                : phase === 'now'
                  ? { top: 60, rotate: 3, scale: 0.85 }
                  : { top: 30, rotate: -2, scale: 0.78 }
          }
          transition={{ type: 'spring', stiffness: 110, damping: 15, rotate: phase === 'rewind' ? { duration: 0.25, repeat: Infinity, type: 'tween' } : undefined }}
        >
          <Cassette className="w-full" spin={t < CUE.end} speed={phase === 'rewind' ? -9 : phase === 'title' ? 2 : 1} />
        </motion.div>

        {phase === 'ask' && (
          <>
            {t < CUE.ask[0] && (
              <motion.div
                className="absolute inset-x-0 top-[760px] text-center font-retro text-[90px] font-black neon-cyan"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 0.6, repeat: Infinity }}
              >
                ▶ PLAY
              </motion.div>
            )}
            <div className="absolute inset-x-[80px] top-[710px] flex flex-wrap content-start justify-center gap-x-9 text-center font-retro text-[92px] leading-tight font-black text-white">
              {ASK.slice(0, said(CUE.ask)).map((w) => (
                <motion.span key={w} initial={{ opacity: 0, y: 70, scale: 1.4 }} animate={{ opacity: 1, y: 0, scale: 1 }} style={{ textShadow: '0 0 18px #00f0ff, 0 0 10px #000' }}>
                  {w}
                </motion.span>
              ))}
            </div>
          </>
        )}

        {phase === 'rewind' && (
          <motion.div
            className="absolute inset-x-0 top-[850px] text-center font-retro will-change-transform text-[110px] font-black neon-pink"
            animate={{ x: [0, -40, 0], opacity: [1, 0.5, 1] }}
            transition={{ duration: 0.3, repeat: Infinity }}
          >
            ◀◀ SPOLER TILBAGE
          </motion.div>
        )}

        <AnimatePresence>
          {phase === 'now' && (
            <motion.div key="now" className="absolute inset-x-[80px] top-[650px] flex flex-col items-center gap-2 text-center" exit={{ opacity: 0, scale: 1.4, transition: { duration: 0.15 } }}>
              {NOW.slice(0, said(CUE.now)).map((w, i) => (
                <motion.span
                  key={w}
                  className={i === 2 ? 'font-display text-[150px] leading-none neon-pink' : 'font-retro text-[80px] leading-tight font-black neon-cyan'}
                  initial={{ opacity: 0, scale: 2 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  {w}
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'title' && (
          <div className="absolute inset-x-0 top-[545px] flex flex-col items-center text-center">
            <motion.div className="font-display text-[190px] leading-none neon-pink" initial={late ? false : { scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
              MIXTAPE
            </motion.div>
            <motion.div
              className="font-retro text-[170px] leading-none font-black text-neon-yellow"
              style={{ textShadow: '0 0 30px #ff8a3d, 0 0 10px #000', visibility: t >= CUE.title[1] ? 'visible' : 'hidden' }}
              animate={t >= CUE.title[1] ? { scale: [2.4, 1], opacity: [0, 1] } : { opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              2026
            </motion.div>
            {t >= CUE.boom && (
              <motion.div className="mt-6 flex flex-col items-center gap-2 font-retro font-bold" initial={late ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <span className="text-[44px] neon-cyan">RUNDE {number}</span>
                {subtitle && <span className="text-[36px] text-white/85">{subtitle}</span>}
              </motion.div>
            )}
          </div>
        )}

        {!late && t >= CUE.boom && <Burst />}
        {!late && t >= CUE.boom && <motion.div className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />}
      </div>
      {song.blocked && (
        <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">Lyd blokeret: klik på skærmen</div>
      )}
    </motion.div>
  )
}
