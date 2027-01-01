import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { LiveMap, MapStop } from '../../core/content'
import { isWrestling } from '../../core/belt'
import { withBuzzer } from '../../core/map'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { Belt } from './Belt'
import { Burst } from './Burst'
import { Cassette } from './Cassette'
import { PerkGiven } from './PerkGiven'
import { TeamBadge } from './Scenes'
import { playFx, powerUp, tick } from './sound'

const STEP_MS = 2600
const HOLD_MS = 5000
/** Skal passe med TRAVEL_MS i kontrolpanelet. */
const TRAVEL_MS = 5200

const COLORS: Record<MapStop['art'], string> = {
  yesno: '#22c55e',
  board: '#00f0ff',
  chance: '#ffe14d',
  timer: '#ff8a3d',
  mixtape: '#ff2bd6',
  buzzer: '#ef4444',
  belt: '#ffd21f',
  secret: '#a855f7',
  winner: '#ffd700',
  round: '#60a5fa',
}

/** Felterne ligger i to rækker: den forreste fra venstre mod højre, den bagerste tilbage igen. */
function place(n: number) {
  const front = Math.ceil(n / 2)
  return Array.from({ length: n }, (_, i) => {
    const back = i >= front
    const col = back ? front - 1 - (i - front) : i
    const x = 230 + (col * 1460) / Math.max(1, front - 1)
    // Perspektiv: den bagerste række er mindre og trukket ind mod midten.
    return back ? { x: 960 + (x - 960) * 0.9, y: 500, s: 0.86 } : { x, y: 865, s: 1 }
  })
}

type Point = { x: number; y: number }
type Spot = Point & { s: number }

/** Vejstykket fra ét felt til det næste: to styrepunkter og slutpunktet. */
function curve(a: Point, b: Point, i: number): [Point, Point, Point] {
  // Svinget fra forreste til bagerste række buer ud til højre.
  if (a.y !== b.y) return [{ x: a.x + 280, y: a.y - 40 }, { x: b.x + 280, y: b.y + 40 }, b]
  const bend = i % 2 ? 60 : -60
  return [{ x: a.x + (b.x - a.x) / 3, y: a.y + bend }, { x: b.x - (b.x - a.x) / 3, y: b.y + bend }, b]
}

/** Punktet midt på vejstykket. */
const midway = (a: Spot, [c1, c2, b]: [Point, Point, Point]): Spot => ({
  x: (a.x + 3 * c1.x + 3 * c2.x + b.x) / 8,
  y: (a.y + 3 * c1.y + 3 * c2.y + b.y) / 8,
  s: a.s,
})

/** Hvor alting ligger på pladen med `n` felter. */
export function boardLayout(n: number) {
  const pos = place(n)
  const curves = pos.slice(1).map((p, i) => curve(pos[i], p, i + 1))
  const road = `M ${pos[0].x} ${pos[0].y} ` + curves.map(([a, b, c]) => `C ${a.x} ${a.y}, ${b.x} ${b.y}, ${c.x} ${c.y}`).join(' ')
  /** Et halvt tal er midt på vejen mellem to felter. */
  const spot = (i: number): Spot | undefined => (Number.isInteger(i) ? pos[i] : pos[Math.floor(i)] && midway(pos[Math.floor(i)], curves[Math.floor(i)]))
  return { pos, road, spot }
}

/** Det udsnit af scenen, vejen ligger i. */
const ROAD = { top: 400, height: 560 }

/** Vejen mellem felterne. Prikkerne har deres eget lærred, så selve vejen ikke skal tegnes om i hvert billede. */
export function Road({ d, still = false }: { d: string; still?: boolean }) {
  const dots = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = dots.current!.getContext('2d')!
    const road = new Path2D(d)
    let raf = 0
    const frame = (now: number) => {
      g.setTransform(1, 0, 0, 1, 0, -ROAD.top)
      g.clearRect(0, 0, 1920, 1080)
      g.strokeStyle = '#00f0ff'
      g.lineWidth = 8
      g.lineCap = 'round'
      g.setLineDash([4, 30])
      g.lineDashOffset = 34 * (1 - ((now / 1200) % 1))
      g.stroke(road)
      if (!still) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [d, still])
  return (
    <>
      <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080">
        <path d={d} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={46} strokeLinecap="round" transform="translate(0 18)" />
        <path d={d} fill="none" stroke="#3b1667" strokeWidth={44} strokeLinecap="round" />
      </svg>
      <canvas ref={dots} width={1920} height={ROAD.height} className="absolute left-0 max-w-none" style={{ top: ROAD.top }} />
    </>
  )
}

export const tokenSize = (teams: number) => (teams <= 2 ? 92 : teams <= 4 ? 70 : 52)

/** Hvornår holdene sætter i gang, og hvornår feltet bliver valgt, når der rykkes videre (ms). */
const MOVE_MS = 900
const PICK_MS = 2200

type Phase = 'wait' | 'move' | 'picked'

/**
 * En rejse på pladen. Genindlæses skærmen, efter rejsen er slut, vises den bare, hvor den endte.
 * `origin` er feltet, holdene stod på i det rolige loop, da rejsen begyndte.
 */
const newTrip = ({ at, startedAt }: LiveMap, origin?: number) => ({
  startedAt,
  looping: at === undefined,
  travel: startedAt !== undefined && Date.now() - startedAt < TRAVEL_MS,
  origin,
})

/**
 * Vejen gennem showet. Uden `at` rejser holdene rundt i et roligt loop, mens reglerne forklares.
 * Med `from` og `startedAt` rykker de ét felt frem, og feltet bliver valgt med lys, lyd og konfetti.
 */
export function MapScene({ map, teams }: { map: LiveMap; teams: Team[] }) {
  const stops = withBuzzer(map.stops)
  const n = stops.length
  const [loop, setLoop] = useState(0)
  const looping = map.at === undefined
  const [trip, setTrip] = useState(() => newTrip(map))
  const { travel, origin } = trip
  const [phase, setPhase] = useState<Phase>(travel ? 'wait' : 'picked')
  // Er pladen allerede på skærmen, bliver den stående, og holdene rykker videre derfra, hvor de er.
  if (trip.startedAt !== map.startedAt) {
    const next = newTrip(map, trip.looping ? loop : undefined)
    setTrip(next)
    setPhase(next.travel ? 'wait' : 'picked')
  }

  useEffect(() => {
    if (!looping) return
    const timer = setTimeout(() => setLoop((a) => (a + 1) % n), loop === n - 1 ? HOLD_MS : STEP_MS)
    return () => clearTimeout(timer)
  }, [looping, loop, n])

  useEffect(() => {
    if (!trip.travel) return
    const move = setTimeout(() => {
      setPhase('move')
      tick()
    }, trip.origin === undefined ? MOVE_MS : 200)
    const pick = setTimeout(() => {
      setPhase('picked')
      if (isWrestling(useShow.getState().snapshot.title)) playFx('ringklokke')
      else powerUp()
    }, PICK_MS)
    return () => {
      clearTimeout(move)
      clearTimeout(pick)
    }
  }, [trip])

  const target = Math.min(n - 1, map.at ?? loop)
  const { surprise } = map
  /** Lykkehjulet er det, holdene rammer lige nu. */
  const ambush = surprise !== undefined && target === surprise.place
  const goal: MapStop = ambush ? { art: 'chance', title: surprise.title } : stops[Math.floor(target)]
  const at = phase === 'wait' ? (origin ?? map.from ?? target) : target
  const picked = !looping && phase === 'picked'

  const { pos, road, spot } = boardLayout(n)
  const goalSpot = spot(target) ?? pos[0]
  const wheelSpot = surprise && spot(surprise.place)

  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const token = tokenSize(teams.length)
  // Før første felt venter holdene ude til venstre.
  const here = spot(at) ?? { x: pos[0].x - 200, y: pos[0].y, s: 1 }

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      {picked ? (
        <motion.h1
          key="picked"
          className="absolute inset-x-0 top-[70px] text-center font-display leading-none whitespace-nowrap"
          style={{ fontSize: Math.min(130, Math.floor(2350 / goal.title.length)), color: '#fff', textShadow: `0 0 30px ${COLORS[goal.art]}, 0 0 80px ${COLORS[goal.art]}` }}
          initial={travel ? { scale: 3, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 13 }}
        >
          {goal.title}
        </motion.h1>
      ) : (
        <h1 className="absolute inset-x-0 top-[42px] text-center font-display text-[96px] leading-none neon-pink">Vejen til sejren</h1>
      )}

      <Road d={road} />

      {/* Bagerste række tegnes først, så den forreste ligger ovenpå. */}
      {stops
        .map((stop, i) => ({ stop, i, p: pos[i] }))
        .sort((a, b) => a.p.y - b.p.y)
        .map(({ stop, i, p }) => (
          <Stop
            key={i}
            stop={stop}
            number={stops.slice(0, i + 1).filter((s) => s.art !== 'chance').length}
            p={p}
            active={i === at}
            picked={picked && i === target}
            done={!looping && i < target}
            dimmed={picked && i !== target}
            pop={travel && stop.art === 'chance' && i === map.from}
          />
        ))}

      {/* Hjulet springer frem midt på vejen, når holdene rammer det. Bagefter er det et almindeligt felt. */}
      <AnimatePresence>
        {surprise && wheelSpot && ambush && picked && (
          <motion.div
            key="hjul"
            className="absolute z-10"
            style={{ left: wheelSpot.x, top: wheelSpot.y }}
            initial={travel ? { scale: 0, rotate: -540, y: -500 } : false}
            animate={{ scale: 1, rotate: 0, y: 0 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 11 }}
          >
            <Stop stop={{ art: 'chance', title: surprise.title }} number={0} p={{ x: 0, y: 0, s: wheelSpot.s }} active picked done={false} dimmed={false} />
          </motion.div>
        )}
      </AnimatePresence>

      {sorted.length > 0 && (
        <motion.div
          className="absolute z-20 flex w-[320px] flex-wrap justify-center gap-2"
          initial={false}
          animate={{ left: here.x - 160, top: here.y - token * 0.15, scale: here.s }}
          transition={{ type: 'spring', stiffness: 55, damping: 13 }}
        >
          {sorted.map((t, i) => (
            <motion.div
              key={`${t.id}-${at}`}
              className="rounded-2xl"
              style={{ boxShadow: `0 0 26px ${t.color}` }}
              animate={{ y: [0, -46, 0, -14, 0] }}
              transition={{ duration: 0.9, delay: i * 0.07 }}
            >
              <TeamBadge team={t} size={token} />
            </motion.div>
          ))}
        </motion.div>
      )}
      {/* Valget: ringe, der breder sig fra feltet, et lysglimt og konfetti */}
      {picked && travel && (
        <>
          {[0, 0.25, 0.5].map((delay) => (
            <motion.div
              key={delay}
              className="pointer-events-none absolute rounded-[50%] border-8 will-change-transform"
              style={{ left: goalSpot.x - 200, top: goalSpot.y - 80, width: 400, height: 160, borderColor: COLORS[goal.art] }}
              initial={{ scale: 0.6, opacity: 1 }}
              animate={{ scale: 3.4, opacity: 0 }}
              transition={{ duration: 1.1, delay, ease: 'easeOut' }}
            />
          ))}
          <motion.div className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
          <Burst />
        </>
      )}

      <PerkGiven teams={teams} />
    </motion.div>
  )
}

type StopProps = { stop: MapStop; number: number; p: { x: number; y: number; s: number }; active: boolean; picked: boolean; done: boolean; dimmed: boolean; /** Uden bevægelse, når pladen kun er bagtæppe. */ still?: boolean; /** Feltet dukker op på pladen for første gang. */ pop?: boolean }

export function Stop({ stop, number, p, active, picked, done, dimmed, still = false, pop = false }: StopProps) {
  const color = COLORS[stop.art]
  const big = stop.art === 'chance' // hjulet skal kunne ses
  return (
    <div className="absolute" style={{ left: p.x, top: p.y, transform: `scale(${p.s})`, opacity: dimmed ? 0.4 : 1, transition: 'opacity 0.5s' }}>
      <motion.div initial={pop ? { scale: 0 } : false} animate={{ scale: picked ? 1.35 : active ? 1.14 : 1 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}>
        {/* Skiven, brikken står på */}
        <svg className="absolute top-[-75px] left-[-180px]" width={360} height={180} viewBox="-180 -75 360 180" style={{ overflow: 'visible' }}>
          <ellipse rx={176} ry={66} fill="none" stroke={color} strokeWidth={20} strokeOpacity={active || picked || big ? 0.3 : 0.1} />
          <path d="M -160 0 V 28 A 160 56 0 0 0 160 28 V 0" fill="#12061f" stroke={color} strokeWidth={4} />
          <ellipse rx={160} ry={56} fill={active ? color : '#24103f'} fillOpacity={active ? 0.55 : 1} stroke={color} strokeWidth={6} />
        </svg>
        <motion.div
          className="absolute bottom-[2px] left-[-150px] flex w-[300px] items-end justify-center will-change-transform"
          animate={{ y: active ? [0, -16, 0] : 0 }}
          transition={active ? { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
        >
          <Art art={stop.art} still={still} />
        </motion.div>
      </motion.div>
      {/* Lange navne brydes over to linjer i stedet for at blive bittesmå. */}
      <div className="absolute top-[88px] left-[-190px] w-[380px] text-center">
        <div
          className="font-retro leading-tight font-black text-white"
          style={{ fontSize: big ? 40 : stop.title.length > 16 ? 30 : Math.min(36, Math.floor(430 / Math.max(10, stop.title.length))), color: big ? color : undefined, textShadow: `0 0 14px ${color}, 0 0 6px #000` }}
        >
          {stop.art !== 'winner' && stop.art !== 'chance' && <span style={{ color }}>{number}. </span>}
          {stop.title}
          {done && <span className="ml-2 text-[#22c55e]">✓</span>}
        </div>
      </div>
    </div>
  )
}

/** Brikkens grafik. Højden er ca. 180 px; hjulet er større. */
function Art({ art, still }: { art: MapStop['art']; still: boolean }) {
  if (art === 'belt') return <Belt width={250} />
  if (art === 'mixtape') return <Cassette spin={!still} className="h-[150px] w-[240px]" />
  if (art === 'chance')
    return (
      <div className="relative">
        <svg width={230} height={230} viewBox="-100 -100 200 200" style={{ animation: still ? undefined : 'spin 6s linear infinite' }}>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4
            const b = a + Math.PI / 4
            return (
              <path
                key={i}
                d={`M 0 0 L ${92 * Math.cos(a)} ${92 * Math.sin(a)} A 92 92 0 0 1 ${92 * Math.cos(b)} ${92 * Math.sin(b)} Z`}
                fill={['#ff2bd6', '#ffe14d', '#00f0ff', '#a855f7'][i % 4]}
              />
            )
          })}
          <circle r={95} fill="none" stroke="#fff" strokeWidth={7} />
          <circle r={24} fill="#1b0b33" stroke="#fff" strokeWidth={6} />
        </svg>
        <svg className="absolute top-[-16px] left-1/2 -translate-x-1/2" width={44} height={48} viewBox="0 0 44 48">
          <path d="M2 2 H42 L22 46 Z" fill="#fff" stroke="#ef4444" strokeWidth={4} />
        </svg>
      </div>
    )
  return (
    <svg width={200} height={180} viewBox="0 0 200 180" style={{ overflow: 'visible' }}>
      {art === 'yesno' &&
        [
          { x: 52, r: -14, c: '#22c55e', t: 'JA' },
          { x: 148, r: 14, c: '#ef4444', t: 'NEJ' },
        ].map((s) => (
          <g key={s.t} transform={`rotate(${s.r} ${s.x} 170)`}>
            <rect x={s.x - 9} y={100} width={18} height={72} rx={8} fill="#fff4e0" />
            <circle cx={s.x} cy={62} r={50} fill={s.c} stroke="#fff" strokeWidth={6} />
            <text x={s.x} y={74} textAnchor="middle" fontFamily="Orbitron, sans-serif" fontWeight={900} fontSize={32} fill="#fff">
              {s.t}
            </text>
          </g>
        ))}
      {art === 'board' &&
        Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={6 + (i % 4) * 48} y={50 + Math.floor(i / 4) * 62} width={42} height={54} rx={8} fill={['#00f0ff', '#ff2bd6', '#ffe14d', '#a855f7'][(i + Math.floor(i / 4)) % 4]} stroke="#fff" strokeWidth={3} />
        ))}
      {art === 'timer' && (
        <g>
          <rect x={86} y={10} width={28} height={20} rx={4} fill="#fff" />
          <circle cx={100} cy={100} r={72} fill="#1b0b33" stroke="#ff8a3d" strokeWidth={12} />
          {/* Kører i css, så de ikke sætter siden op på ny i hvert billede. */}
          <g style={{ transformBox: 'view-box', transformOrigin: '100px 100px', animation: still ? undefined : 'spin 3s linear infinite' }}>
            <path d="M100 100 V48" stroke="#fff" strokeWidth={9} strokeLinecap="round" />
          </g>
          <circle cx={100} cy={100} r={10} fill="#ff8a3d" />
        </g>
      )}
      {art === 'buzzer' && (
        <g>
          <path d="M20 130 H180 L170 172 H30 Z" fill="#374151" stroke="#fff" strokeWidth={4} />
          <path d="M40 130 C40 40 160 40 160 130 Z" fill="#ef4444" stroke="#fff" strokeWidth={5} />
          <ellipse cx={76} cy={88} rx={18} ry={10} fill="#fff" opacity={0.6} transform="rotate(-35 76 88)" />
          <path d="M28 52 L48 70 M100 26 V50 M172 52 L152 70" stroke="#ffe14d" strokeWidth={9} strokeLinecap="round" />
        </g>
      )}
      {art === 'secret' && (
        <g>
          <rect x={40} y={74} width={120} height={98} rx={18} fill="#2d0f4f" stroke="#a855f7" strokeWidth={8} />
          <path d="M64 74 V50 a36 36 0 0 1 72 0 V74" fill="none" stroke="#a855f7" strokeWidth={14} />
          <text x={100} y={148} textAnchor="middle" fontFamily="Orbitron, sans-serif" fontWeight={900} fontSize={76} fill="#fff" style={{ animation: still ? undefined : 'bulbs 0.8s ease-in-out infinite alternate' }}>
            ?
          </text>
        </g>
      )}
      {art === 'winner' && (
        <g fill="#ffd700" stroke="#fff" strokeWidth={4}>
          <path d="M55 20 H145 V70 C145 100 125 118 100 118 C75 118 55 100 55 70 Z" />
          <path d="M55 34 H28 C28 72 40 86 62 88 M145 34 H172 C172 72 160 86 138 88" fill="none" stroke="#ffd700" strokeWidth={12} />
          <path d="M90 118 H110 V148 H136 V172 H64 V148 H90 Z" />
        </g>
      )}
      {art === 'round' && <path d="M100 14 L124 70 L184 76 L138 116 L152 174 L100 142 L48 174 L62 116 L16 76 L76 70 Z" fill="#60a5fa" stroke="#fff" strokeWidth={5} />}
    </svg>
  )
}
