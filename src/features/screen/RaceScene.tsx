import { motion } from 'motion/react'
import { memo, useEffect, useState } from 'react'
import { RACE_SECONDS } from '../../core/music'
import { racers, type Racer } from '../../core/race'
import type { ScoreEvent, Team } from '../../core/types'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'
import { Vehicle, VEHICLE_H, VEHICLE_W } from './Vehicles'

// Tiderne passer med lyden: scripts/make-team-sounds.py.
const LIGHTS = [0.8, 1.6, 2.4]
const GO = LIGHTS[2]
/** Førerholdet trykker sømmet i bund. */
const TURBO = 8
/** Alle er på deres plads, og champagnen springer. */
const DONE = 9.6

const HORIZON = 330
const PARTY = ['#ff2bd6', '#00f0ff', '#ffe14d', '#39ff88']

/** Holdene kører ræs gennem neonbyen og ender i samme rækkefølge som på stillingen, der kommer bagefter. */
export function RaceScene({ startedAt, teams, events }: { startedAt: number; teams: Team[]; events: ScoreEvent[] }) {
  // Genindlæses skærmen midt i ræset, fortsætter det derfra. Pointene er dem, der gjaldt ved starten.
  const [offset] = useState(() => Math.max(0, Date.now() - startedAt) / 1000)
  const [field] = useState(() => racers(teams, events))
  const go = useAfter(GO - offset)
  const done = useAfter(DONE - offset)
  useEffect(() => playFx('raes', (Date.now() - startedAt) / 1000), [startedAt])

  const lane = (1080 - HORIZON - 40) / field.length
  // Få hold får store biler; mange hold må gerne overlappe lidt.
  const scale = Math.min(0.92, (lane * (field.length > 3 ? 1.35 : 1.05)) / VEHICLE_H)
  const tied = field.every((r) => r.score === field[0].score)
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#160a26]" data-race>
      <Scenery moving={go} />
      {field.map((r, i) => (
        <Car key={r.team.id} racer={r} offset={offset} scale={scale} crowded={field.length > 4} bottom={HORIZON + 30 + lane * (i + 1)} go={go} done={done} />
      ))}
      <div className="absolute inset-x-0 top-[28px] text-center">
        {done ? (
          <motion.h1 className="font-retro text-[92px] leading-none font-black neon-pink" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 16 }}>
            {tied ? 'DØDT LØB!' : 'STILLINGEN LIGE NU'}
          </motion.h1>
        ) : go ? (
          <h1 className="font-display text-[104px] leading-none neon-pink">NEONRÆS</h1>
        ) : (
          <Lights offset={offset} />
        )}
      </div>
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

const Lights = ({ offset }: { offset: number }) => (
  <div className="mx-auto flex w-max gap-8 rounded-full border-4 border-white/30 bg-[#0b0614] px-10 py-5">
    {LIGHTS.map((at, i) => {
      const color = i === 2 ? '#39ff88' : '#ff3b5c'
      return <motion.div key={at} className="size-[110px] rounded-full" style={{ background: color, boxShadow: `0 0 60px ${color}` }} initial={{ opacity: 0.12 }} animate={{ opacity: 1 }} transition={{ delay: at - offset - (i === 2 ? 0.12 : 0), duration: 0.05 }} />
    })}
  </div>
)

const TIMES = [0, GO, 4.6, 6.6, TURBO, DONE, RACE_SECONDS].map((t) => t / RACE_SECONDS)

function Car({ racer: { team, score, vehicle, way }, offset, scale, crowded, bottom, go, done }: { racer: Racer; offset: number; scale: number; crowded: boolean; bottom: number; go: boolean; done: boolean }) {
  const width = VEHICLE_W * scale
  const place = (share: number) => 50 + share * (1920 - width - 120)
  const [start, a, b, c, end] = way.map(place)
  const winner = vehicle === 'cabriolet'
  const right = way[4] <= 0.5 // skiltet står på den side, hvor der er plads
  const room = right ? 1920 - end - width - 60 : end - 60
  // Orbitron er ca. 0,85 em bred pr. tegn.
  const nameSize = Math.max(24, Math.min(crowded ? 34 : 76, 190 * scale, Math.floor(Math.min(room, 800) / (team.name.length * 0.85))))
  return (
    <motion.div
      className="absolute left-0"
      style={{ top: bottom - VEHICLE_H * scale, width, height: VEHICLE_H * scale }}
      initial={{ x: start }}
      animate={{ x: [start, start, a, b, c, end, end] }}
      transition={{ delay: -offset, duration: RACE_SECONDS, times: TIMES, ease: ['linear', 'easeInOut', 'easeInOut', 'easeInOut', 'easeInOut', 'linear'] }}
    >
      {winner && go && !done && <Flames scale={scale} delay={TURBO - GO} />}
      <motion.div className="absolute top-0 left-0" animate={{ y: [0, -5, 1, -3, 0] }} transition={{ duration: go ? 0.42 : 0.2, repeat: Infinity, ease: 'linear' }}>
        <div className="origin-top-left" style={{ transform: `scale(${scale})`, width: VEHICLE_W, height: VEHICLE_H }}>
          <Vehicle kind={vehicle} color={team.color} rolling={go} party={done}>
            <TeamBadge team={team} size={230} />
          </Vehicle>
        </div>
      </motion.div>
      {winner && done && <Champagne scale={scale} />}
      {done && (
        <motion.div
          className={`absolute top-1/2 flex font-retro leading-[1.2] font-black whitespace-nowrap ${crowded ? 'gap-4' : `flex-col ${right ? 'items-start' : 'items-end'}`}`}
          style={{ [right ? 'left' : 'right']: width + 24, y: '-50%', color: team.color, textShadow: '0 0 6px #0b0614, 0 4px 0 #0b0614, 0 0 30px #0b0614' }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.15 }}
        >
          <span style={{ fontSize: nameSize }}>{team.name}</span>
          <span className="text-white" style={{ fontSize: nameSize * 0.8 }}>{score} point</span>
        </motion.div>
      )}
    </motion.div>
  )
}

const Flames = ({ scale, delay }: { scale: number; delay: number }) => (
  <motion.div className="absolute" style={{ right: `calc(100% - ${26 * scale}px)`, bottom: 70 * scale }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay, duration: 0.1 }}>
    <motion.svg viewBox="0 0 260 90" className="block origin-right" style={{ width: 260 * scale }} animate={{ scaleX: [1, 0.7, 1.1, 0.8, 1] }} transition={{ duration: 0.25, repeat: Infinity }}>
      <path d="M260 15 L90 5 L150 28 L0 45 L150 62 L90 85 L260 75Z" fill="#ff2bd6" />
      <path d="M260 28 L150 24 L180 38 L80 45 L180 54 L150 68 L260 62Z" fill="#ffe14d" />
    </motion.svg>
  </motion.div>
)

const DROPS = Array.from({ length: 34 }, (_, i) => ({ x: -90 - ((i * 71) % 330), up: 170 + ((i * 97) % 260), size: 12 + ((i * 5) % 16), delay: (i % 17) * 0.07, color: ['#fff', '#ffe14d', PARTY[i % 4]][i % 3] }))
/** Proppen er røget af flasken på bagsmækken. */
const Champagne = ({ scale }: { scale: number }) => (
  <div className="absolute" style={{ left: 78 * scale, top: 175 * scale, transform: `scale(${Math.max(scale, 0.5)})` }}>
    {DROPS.map((d, i) => (
      <motion.span key={i} className="absolute rounded-full" style={{ width: d.size, height: d.size, background: d.color }} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: d.x, y: [0, -d.up, 160], opacity: [0, 1, 1, 0] }} transition={{ delay: d.delay, duration: 1.2, repeat: 2, ease: 'easeOut' }} />
    ))}
  </div>
)

const STRIP = 1920
const loop = (moving: boolean, seconds: number) => (moving ? { animate: { x: [0, -STRIP] }, transition: { duration: seconds, repeat: Infinity, ease: 'linear' as const } } : { animate: { x: 0 } })

/** Solnedgang, neonby, palmer og vej. Kun strimlerne flyttes, så intet skal tegnes om undervejs. */
const Scenery = memo(({ moving }: { moving: boolean }) => (
  <>
    <div className="absolute inset-x-0 top-0" style={{ height: HORIZON, background: 'linear-gradient(#1b0b3a, #5b1478 45%, #ff4f8b 85%, #ff9a5a)' }} />
    <div className="absolute rounded-full" style={{ left: 710, top: 60, width: 500, height: 500, background: 'linear-gradient(#ffe14d, #ff8a3d 45%, #ff2bd6 80%)' }} />
    <motion.div className="absolute left-0 flex" style={{ top: HORIZON - 190 }} {...loop(moving, 14)}>
      {[0, 1].map((k) => <Skyline key={k} />)}
    </motion.div>
    <div className="absolute inset-x-0 bottom-0 border-t-[10px] border-neon-cyan bg-[#1a1030]" style={{ top: HORIZON, boxShadow: '0 -4px 50px #00f0ff' }} />
    {[0.36, 0.68].map((y) => (
      <motion.div key={y} className="absolute left-0 flex" style={{ top: HORIZON + (1080 - HORIZON) * y }} {...loop(moving, 1.5)}>
        {Array.from({ length: 16 }, (_, i) => <div key={i} className="mr-[120px] h-[14px] w-[120px] shrink-0 bg-[#ff2bd6]" />)}
      </motion.div>
    ))}
    <motion.div className="absolute left-0 flex" style={{ top: HORIZON - 285 }} {...loop(moving, 4)}>
      {[0, 1].map((k) => <Palms key={k} />)}
    </motion.div>
  </>
))

const TOWERS = Array.from({ length: 16 }, (_, i) => ({ h: 60 + ((i * 53) % 120), color: PARTY[(i * 3) % 4] }))
const Skyline = () => (
  <svg viewBox="0 0 1920 190" className="block h-[190px] w-[1920px] shrink-0">
    {TOWERS.map(({ h, color }, i) => (
      <g key={i}>
        <rect x={i * 120 + 6} y={190 - h} width="104" height={h} fill="#160a26" stroke={color} strokeWidth="4" />
        {Array.from({ length: Math.floor((h - 16) / 26) * 3 }, (_, k) => (k * 7 + i * 5) % 4 !== 0 && <rect key={k} x={i * 120 + 20 + (k % 3) * 28} y={204 - h + Math.floor(k / 3) * 26} width="16" height="12" fill={color} opacity="0.8" />)}
      </g>
    ))}
  </svg>
)

const Palms = () => (
  <svg viewBox="0 0 1920 290" className="block h-[290px] w-[1920px] shrink-0">
    {[150, 790, 1430].map((x) => (
      <g key={x} transform={`translate(${x} 290)`}>
        <path d="M-12 0 Q-4 -110 14 -190 L28 -186 Q14 -100 14 0Z" fill="#0b0614" />
        {[-170, -140, -100, -60, -25, 5].map((a) => (
          <path key={a} d="M0 0 Q55 -42 125 6 Q60 -12 0 12Z" fill="#0b0614" transform={`translate(20 -190) rotate(${a})`} />
        ))}
      </g>
    ))}
  </svg>
)
