import { motion } from 'motion/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { RACE_SECONDS } from '../../core/music'
import { racers, type Racer } from '../../core/race'
import type { ScoreEvent, Team } from '../../core/types'
import { IntroBackdrop } from './IntroBackdrop'
import { burst, confetti, flash, lasers, palms, speedLines, speedometer, synth } from './introStyle'
import { easeIn, mix, ramp, rnd, type G } from './roundIntros/draw'
import { TeamBadge } from './Scenes'
import { Sign } from './ScoreboardScene'
import { playFx } from './sound'
import { Vehicle, VEHICLE_H, VEHICLE_W } from './Vehicles'

// Tiderne passer med lyden: scripts/make-team-sounds.py.
const COUNT = [0, 0.8, 1.6]
const GO = 2.4
/** Førerholdet trykker sømmet i bund. */
const TURBO = 8
/** Alle er på deres plads, og champagnen springer. */
const DONE = 9.6

/** Så langt er vejen kørt. Farten stiger fra GO, tager til ved TURBO og falder til ro bagefter. */
const driven = (t: number) => Math.max(0, Math.min(t, TURBO) - GO) + 2 * Math.max(0, Math.min(t, DONE) - TURBO) + 0.35 * Math.max(0, t - DONE)

function paint(g: G, t: number) {
  synth(g, t, driven(t) * 5, mix(0.35, 1, ramp(t, GO, 4)))
  palms(g, driven(t) * 1.8)
  if (t > GO && t < DONE) {
    speedLines(g, t, t < TURBO ? 0.35 : 1)
    speedometer(g, 1740, 170, 0.6 * ramp(t, GO, TURBO - GO) + 0.4 * easeIn(ramp(t, TURBO, DONE - TURBO)))
  }
  if (t > DONE) {
    lasers(g, t, 0.45)
    confetti(g, t, DONE, 130)
    for (let i = 0; i < 9; i++) burst(g, 120 + rnd(i + 60) * 1680, 120 + rnd(i + 70) * 330, ramp(t, DONE + i * 0.3, 1.1), 40, 360, i + 60)
  }
  flash(g, t, GO)
  flash(g, t, DONE)
}

/** Holdene kører ind i introens solnedgang og ender i samme rækkefølge som på stillingen, der kommer bagefter. */
export function RaceScene({ startedAt, teams, events }: { startedAt: number; teams: Team[]; events: ScoreEvent[] }) {
  // Genindlæses skærmen midt i ræset, fortsætter det derfra. Pointene er dem, der gjaldt ved starten.
  const [offset] = useState(() => Math.max(0, Date.now() - startedAt) / 1000)
  const [field] = useState(() => racers(teams, events))
  const two = useAfter(COUNT[1] - offset)
  const one = useAfter(COUNT[2] - offset)
  const go = useAfter(GO - offset)
  const title = useAfter(GO + 1 - offset)
  const done = useAfter(DONE - offset)
  useEffect(() => playFx('raes', (Date.now() - startedAt) / 1000), [startedAt])

  const tied = field.every((r) => r.score === field[0].score)
  const [word, color] = title ? ['NEONRÆS', '#ff2bd6'] : go ? ['GO!', '#ffe14d'] : one ? ['1', '#ff2438'] : two ? ['2', '#ffe14d'] : ['3', '#00f0ff']
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0221]" data-race>
      <IntroBackdrop startedAt={startedAt} paint={paint} />
      {field.map((r, i) => (
        <Car key={r.team.id} racer={r} lane={i - (field.length - 1) / 2} count={field.length} offset={offset} go={go} done={done} />
      ))}
      {done ? (
        <Sign text={tied ? 'DØDT LØB!' : undefined} />
      ) : (
        <motion.div
          key={word}
          className="absolute inset-x-0 text-center font-retro leading-none font-black intro-neon"
          style={{ '--c': color, top: title ? 60 : 50, fontSize: title ? 130 : 270 } as CSSProperties}
          initial={{ scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {word}
        </motion.div>
      )}
    </div>
  )
}

function useAfter(seconds: number) {
  const [over, setOver] = useState(seconds <= 0)
  const [ms] = useState(seconds * 1000)
  useEffect(() => {
    if (ms <= 0) return
    const timer = setTimeout(() => setOver(true), ms)
    return () => clearTimeout(timer)
  }, [ms])
  return over
}

const TIMES = [0, GO, 4.6, 6.6, TURBO, DONE, RACE_SECONDS].map((t) => t / RACE_SECONDS)

type CarProps = { racer: Racer; /** 0 er midt på vejen. */ lane: number; count: number; offset: number; go: boolean; done: boolean }

function Car({ racer: { team, score, vehicle, way }, lane, count, offset, go, done }: CarProps) {
  // Forrest i ræset er længst væk, så bilen bliver mindre og rykker op mod solen. Med mange hold bliver alle mindre.
  const size = Math.min(1, 2.9 / count)
  const depth = [way[0], way[0], ...way.slice(1), way[way.length - 1]]
  const scale = depth.map((d) => size * mix(1, 0.7, d))
  const bottom = depth.map((d) => mix(1062, 890, d))
  const spread = Math.min(840, 1800 / count)
  const x = depth.map((d) => 960 + lane * spread * mix(1, count > 2 ? 0.94 : 0.8, d))
  const move = { delay: -offset, duration: RACE_SECONDS, times: TIMES, ease: ['linear', 'easeInOut', 'easeInOut', 'easeInOut', 'easeInOut', 'linear'] as ('linear' | 'easeInOut')[] }
  const winner = vehicle === 'cabriolet'
  // Orbitron er ca. 0,85 em bred pr. tegn. Skriften skaleres med køretøjet.
  const last = scale[scale.length - 1]
  const nameSize = Math.min(66 / last, (spread - 24) / last / (Math.max(team.name.length, 7) * 0.85))
  return (
    <motion.div
      className="absolute top-0 left-0 origin-bottom"
      style={{ width: VEHICLE_W, height: VEHICLE_H, marginLeft: -VEHICLE_W / 2, marginTop: -VEHICLE_H }}
      initial={{ x: x[0], y: bottom[0], scale: scale[0] }}
      animate={{ x, y: bottom, scale }}
      transition={move}
    >
      {winner && go && !done && <Flames delay={TURBO - GO} />}
      <motion.div animate={{ y: [0, -5, 1, -3, 0] }} transition={{ duration: go ? 0.42 : 0.2, repeat: Infinity, ease: 'linear' }}>
        <Vehicle kind={vehicle} color={team.color} rolling={go} party={done} badge={(s) => <TeamBadge team={team} size={s} />} />
      </motion.div>
      {winner && done && <Champagne />}
      {done && (
        <motion.div
          className="absolute bottom-full left-1/2 mb-[-12px] flex flex-col items-center font-retro leading-[1.15] font-black whitespace-nowrap intro-neon"
          style={{ '--c': team.color, x: '-50%', fontSize: nameSize } as unknown as CSSProperties}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.15 }}
        >
          <span>{team.name}</span>
          <span style={{ fontSize: '0.85em' }}>{score} point</span>
        </motion.div>
      )}
    </motion.div>
  )
}

/** To flammer ud af udstødningen. */
const Flames = ({ delay }: { delay: number }) => (
  <motion.div className="absolute inset-0 z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay, duration: 0.1 }}>
    {[150, 340].map((left) => (
      <motion.svg key={left} viewBox="0 0 70 110" className="absolute top-[462px] w-[70px] origin-top" style={{ left }} animate={{ scaleY: [1, 0.65, 1.15, 0.8, 1] }} transition={{ duration: 0.25, repeat: Infinity }}>
        <path d="M5 0 Q-5 50 35 110 Q75 50 65 0Z" fill="#ff2bd6" />
        <path d="M18 0 Q12 34 35 74 Q58 34 52 0Z" fill="#ffe14d" />
      </motion.svg>
    ))}
  </motion.div>
)

const DROPS = Array.from({ length: 34 }, (_, i) => ({ x: ((i * 71) % 380) - 230, up: 190 + ((i * 97) % 280), size: 14 + ((i * 5) % 18), delay: (i % 17) * 0.07, color: ['#fff', '#ffe14d', '#ff2bd6', '#00f0ff'][i % 4] }))
/** Proppen er røget af flasken på bagsmækken. */
const Champagne = () => (
  <div className="absolute top-[275px] left-[485px]">
    {DROPS.map((d, i) => (
      <motion.span key={i} className="absolute rounded-full" style={{ width: d.size, height: d.size, background: d.color }} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: d.x, y: [0, -d.up, 160], opacity: [0, 1, 1, 0] }} transition={{ delay: d.delay, duration: 1.2, repeat: 2, ease: 'easeOut' }} />
    ))}
  </div>
)
