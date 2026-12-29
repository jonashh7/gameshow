import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Vehicle as Kind } from '../../core/race'

/** Set bagfra som bilen i showets intro. Tegnet i 560 × 520 med vejen i y = 510 og midten i x = 280. */
export const VEHICLE_W = 560
export const VEHICLE_H = 520

const INK = '#0a0612'
const DARK = '#1c0a33'
const PHOTO = 330
/** Hvor langt nede underkanten af holdets billede sidder. Køretøjet tegnes ovenpå. */
const SEAT: Record<Kind, number> = { cabriolet: 384, ladcykel: 372, knallert: 366, trehjuler: 374 }

/** Køretøjet med holdets billede ombord. Billedet er én stor ramme, så det passer, uanset hvor mange der er på det. */
export function Vehicle({ kind, color, rolling, party, badge }: { kind: Kind; color: string; rolling: boolean; party: boolean; badge: (size: number) => ReactNode }) {
  return (
    <div className="relative" style={{ width: VEHICLE_W, height: VEHICLE_H }} data-vehicle={kind}>
      <svg viewBox="0 0 560 520" className="absolute inset-0 overflow-visible">
        <ellipse cx="280" cy="510" rx={kind === 'cabriolet' ? 285 : 200} ry="24" fill="rgba(0,0,0,.6)" />
        {kind === 'trehjuler' && <Handlebar color={color} rolling={rolling} />}
        {kind === 'knallert' && <Mirrors />}
        {kind === 'ladcykel' && <path d="M62 250 H498 L470 440 H90Z" fill={color} stroke={INK} strokeWidth={10} strokeLinejoin="round" />}
      </svg>
      <motion.div className="absolute origin-bottom rounded-2xl" style={{ left: (VEHICLE_W - PHOTO) / 2, top: SEAT[kind] - PHOTO, boxShadow: `0 0 50px ${color}` }} animate={{ rotate: party && kind === 'cabriolet' ? [-5, 5, -5] : rolling ? [-1.5, 1.5, -1.5] : 0 }} transition={{ duration: 0.5, repeat: Infinity, ease: 'easeInOut' }}>
        {badge(PHOTO)}
      </motion.div>
      <svg viewBox="0 0 560 520" className="absolute inset-0 overflow-visible">
        {kind === 'cabriolet' && <Cabriolet color={color} party={party} rolling={rolling} />}
        {kind === 'ladcykel' && <CargoBike color={color} rolling={rolling} />}
        {kind === 'knallert' && <Moped color={color} rolling={rolling} />}
        {kind === 'trehjuler' && <Tricycle color={color} rolling={rolling} />}
      </svg>
    </div>
  )
}

/** Et hjul set bagfra. Mønstret løber nedad, når det ruller. */
function Tyre({ x, y, w, h, rolling }: { x: number; y: number; w: number; h: number; rolling: boolean }) {
  const id = `daek-${x}-${y}`
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={w * 0.3} /></clipPath>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.3} fill={INK} />
      <g clipPath={`url(#${id})`}>
        <motion.g animate={rolling ? { y: [0, 18] } : { y: 0 }} transition={rolling ? { duration: 0.12, repeat: Infinity, ease: 'linear' } : { duration: 0 }}>
          {Array.from({ length: Math.ceil(h / 18) + 2 }, (_, i) => <rect key={i} x={x} y={y - 18 + i * 18} width={w} height={6} fill="#3b2a5c" />)}
        </motion.g>
      </g>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.3} fill="none" stroke={INK} strokeWidth={8} />
    </g>
  )
}

const Plate = ({ y, text }: { y: number; text: string }) => (
  <>
    <rect x="214" y={y} width="132" height="38" rx="6" fill="#ffe14d" />
    <text x="280" y={y + 29} textAnchor="middle" fontSize="28" fontWeight="900" fontFamily="Orbitron" fill={DARK}>{text}</text>
  </>
)
const Light = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <>
    <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx="16" fill="#ff1030" opacity="0.28" />
    <rect x={x} y={y} width={w} height={h} fill="#ff2040" />
  </>
)

type Props = { color: string; rolling: boolean }

/** Den hvide bil fra introen med kalechen nede og holdets farve på linjerne. */
function Cabriolet({ color, party, rolling }: Props & { party: boolean }) {
  return (
    <>
      <Tyre x={45} y={444} w={80} h={66} rolling={rolling} />
      <Tyre x={435} y={444} w={80} h={66} rolling={rolling} />
      {/* Champagnen på bagsmækken */}
      <path d={party ? 'M478 366 V318 Q478 304 485 296 V278 H499 V296 Q506 304 506 318 V366Z' : 'M478 366 V318 Q478 304 485 296 V278 Q483 262 492 262 Q501 262 499 278 V296 Q506 304 506 318 V366Z'} fill="#1f9d55" stroke={INK} strokeWidth={5} />
      <path d="M462 336 H522 L514 380 H470Z" fill="#dbe4f0" stroke={INK} strokeWidth={5} />
      <defs>
        <linearGradient id="bil-hvid" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#c8b9e8" /></linearGradient>
      </defs>
      <path d="M18 474 L12 399 Q25 374 80 370 H480 Q535 374 548 399 L542 474Z" fill="url(#bil-hvid)" />
      <path d="M22 384 Q34 374 80 370 H480 Q526 374 538 384" fill="none" stroke={color} strokeWidth={10} />
      <rect x="30" y="396" width="500" height="46" fill={DARK} />
      {[38, 402].map((x) => [0, 1, 2].map((k) => <Light key={x + k} x={x + k * 41} y={402} w={36} h={34} />))}
      <Plate y={448} text="QUIZ" />
    </>
  )
}

function Tricycle({ color, rolling }: Props) {
  return (
    <>
      <path d="M110 456 H450 M280 456 V380" stroke={INK} strokeWidth={36} strokeLinecap="round" />
      <path d="M110 456 H450 M280 456 V380" stroke={color} strokeWidth={18} strokeLinecap="round" />
      <Tyre x={74} y={398} w={56} h={112} rolling={rolling} />
      <Tyre x={430} y={398} w={56} h={112} rolling={rolling} />
      <path d="M112 362 H448 Q462 404 408 408 H152 Q98 404 112 362Z" fill="#ffe14d" stroke={INK} strokeWidth={8} />
      <Plate y={424} text="BABY" />
    </>
  )
}

/** Styret stikker ud på begge sides af billedet og har frynser. */
const Handlebar = ({ color, rolling }: Props) => (
  <>
    <path d="M58 212 H502" stroke={INK} strokeWidth={30} strokeLinecap="round" />
    <path d="M58 212 H502" stroke={color} strokeWidth={14} strokeLinecap="round" />
    {[[52, -1], [508, 1]].map(([x, side]) =>
      ['#ff2bd6', '#ffe14d', '#00f0ff'].map((c, i) => (
        <motion.path key={x + c} d={`M${x} 214 q${side * (14 + i * 14)} 34 ${side * (8 + i * 22)} 92`} fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" animate={rolling ? { rotate: [-8, 8, -8] } : {}} transition={{ duration: 0.3 + i * 0.06, repeat: Infinity }} />
      )),
    )}
  </>
)

function CargoBike({ color, rolling }: Props) {
  return (
    <>
      <path d="M76 340 H484 L470 440 H90Z" fill={color} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
      <path d="M84 388 H476" stroke={INK} strokeWidth={6} />
      <Tyre x={254} y={372} w={52} h={138} rolling={rolling} />
      <path d="M196 330 Q280 306 364 330 Q352 364 280 366 Q208 364 196 330Z" fill={DARK} stroke={INK} strokeWidth={8} />
      <Light x={262} y={380} w={36} h={26} />
    </>
  )
}

function Moped({ color, rolling }: Props) {
  return (
    <>
      <Tyre x={240} y={396} w={80} h={114} rolling={rolling} />
      <path d="M140 356 H420 L396 428 Q388 446 360 446 H200 Q172 446 164 428Z" fill={color} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      <path d="M126 342 H434 Q440 372 410 372 H150 Q120 372 126 342Z" fill={DARK} stroke={INK} strokeWidth={8} />
      <Light x={220} y={384} w={120} h={24} />
      <Plate y={416} text="45" />
      <path d="M398 470 H452" stroke="#c8b9e8" strokeWidth={26} strokeLinecap="round" />
    </>
  )
}

const Mirrors = () => (
  <>
    {[1, -1].map((side) => (
      <g key={side} transform={side < 0 ? 'translate(560 0) scale(-1 1)' : undefined}>
        <path d="M130 250 H60 V176" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="60" cy="150" r="32" fill="#00f0ff" stroke={INK} strokeWidth={9} />
      </g>
    ))}
  </>
)
