import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { MapStop } from '../../core/content'
import type { Team } from '../../core/types'
import { Cassette } from './Cassette'
import { TeamBadge } from './Scenes'

const STEP_MS = 2600
const HOLD_MS = 5000

const COLORS: Record<MapStop['art'], string> = {
  yesno: '#22c55e',
  board: '#00f0ff',
  chance: '#ffe14d',
  timer: '#ff8a3d',
  mixtape: '#ff2bd6',
  buzzer: '#ef4444',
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

/** Vejen gennem showet. Holdene rejser fra felt til felt i et roligt loop. */
export function MapScene({ stops, teams }: { stops: MapStop[]; teams: Team[] }) {
  const [at, setAt] = useState(0)
  const n = stops.length
  useEffect(() => {
    const timer = setTimeout(() => setAt((a) => (a + 1) % n), at === n - 1 ? HOLD_MS : STEP_MS)
    return () => clearTimeout(timer)
  }, [at, n])

  const pos = place(n)
  const road = pos
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`
      const prev = pos[i - 1]
      // Svinget fra forreste til bagerste række buer ud til højre.
      if (prev.y !== p.y) return `C ${prev.x + 280} ${prev.y - 40}, ${p.x + 280} ${p.y + 40}, ${p.x} ${p.y}`
      const bend = i % 2 ? 60 : -60
      return `C ${prev.x + (p.x - prev.x) / 3} ${prev.y + bend}, ${p.x - (p.x - prev.x) / 3} ${p.y + bend}, ${p.x} ${p.y}`
    })
    .join(' ')

  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const token = teams.length <= 2 ? 92 : teams.length <= 4 ? 70 : 52
  const here = pos[at]

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <h1 className="absolute inset-x-0 top-[42px] text-center font-display text-[96px] leading-none neon-pink">Vejen til sejren</h1>

      <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080">
        <path d={road} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={46} strokeLinecap="round" transform="translate(0 18)" />
        <path d={road} fill="none" stroke="#3b1667" strokeWidth={44} strokeLinecap="round" />
        <motion.path
          d={road}
          fill="none"
          stroke="#00f0ff"
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray="4 30"
          animate={{ strokeDashoffset: [34, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
        />
      </svg>

      {/* Bagerste række tegnes først, så den forreste ligger ovenpå. */}
      {stops
        .map((stop, i) => ({ stop, i, p: pos[i] }))
        .sort((a, b) => a.p.y - b.p.y)
        .map(({ stop, i, p }) => (
          <Stop key={i} stop={stop} number={stops.slice(0, i + 1).filter((s) => s.art !== 'chance').length} p={p} active={i === at} />
        ))}

      {sorted.length > 0 && (
        <motion.div
          className="absolute flex w-[320px] flex-wrap justify-center gap-2"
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
    </motion.div>
  )
}

function Stop({ stop, number, p, active }: { stop: MapStop; number: number; p: { x: number; y: number; s: number }; active: boolean }) {
  const color = COLORS[stop.art]
  const big = stop.art === 'chance' // chancehjulet skal kunne ses
  return (
    <div className="absolute" style={{ left: p.x, top: p.y, transform: `scale(${p.s})` }}>
      <motion.div animate={{ scale: active ? 1.14 : 1 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}>
        {/* Skiven, brikken står på */}
        <svg className="absolute top-[-75px] left-[-180px]" width={360} height={180} viewBox="-180 -75 360 180" style={{ filter: `drop-shadow(0 0 ${active || big ? 34 : 12}px ${color})` }}>
          <path d="M -160 0 V 28 A 160 56 0 0 0 160 28 V 0" fill="#12061f" stroke={color} strokeWidth={4} />
          <ellipse rx={160} ry={56} fill={active ? color : '#24103f'} fillOpacity={active ? 0.55 : 1} stroke={color} strokeWidth={6} />
        </svg>
        <motion.div
          className="absolute bottom-[2px] left-[-150px] flex w-[300px] items-end justify-center"
          animate={{ y: active ? [0, -16, 0] : 0 }}
          transition={active ? { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
        >
          <Art art={stop.art} />
        </motion.div>
      </motion.div>
      <div className="absolute top-[88px] left-[-190px] w-[380px] text-center">
        <div
          className="font-retro leading-tight font-black text-white"
          style={{ fontSize: big ? 40 : Math.min(36, Math.floor(430 / Math.max(10, stop.title.length))), color: big ? color : undefined, textShadow: `0 0 14px ${color}, 0 0 6px #000` }}
        >
          {stop.art !== 'winner' && stop.art !== 'chance' && <span style={{ color }}>{number}. </span>}
          {stop.title}
        </div>
      </div>
    </div>
  )
}

/** Brikkens grafik. Højden er ca. 180 px; chancehjulet er større. */
function Art({ art }: { art: MapStop['art'] }) {
  if (art === 'mixtape') return <Cassette spin className="h-[150px] w-[240px]" />
  if (art === 'chance')
    return (
      <div className="relative">
        <motion.svg width={230} height={230} viewBox="-100 -100 200 200" animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}>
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
        </motion.svg>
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
          <motion.path d="M100 100 V48" stroke="#fff" strokeWidth={9} strokeLinecap="round" style={{ transformBox: 'view-box', transformOrigin: '100px 100px' }} animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }} />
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
          <motion.text x={100} y={148} textAnchor="middle" fontFamily="Orbitron, sans-serif" fontWeight={900} fontSize={76} fill="#fff" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
            ?
          </motion.text>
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
