import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Vehicle as Kind } from '../../core/race'

/** Tegnet i 600 × 400 med hjulene på y = 390. Alle kører mod højre. */
export const VEHICLE_W = 600
export const VEHICLE_H = 400

const INK = '#0b0614'
const line = { stroke: INK, strokeWidth: 9, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Hvor holdets billede (230 × 230) sidder. Køretøjet tegnes ovenpå, så billedet står nede i det. */
const SEAT: Record<Kind, { left: number; top: number }> = {
  cabriolet: { left: 160, top: 42 },
  ladcykel: { left: 318, top: 12 },
  knallert: { left: 130, top: 22 },
  trehjuler: { left: 128, top: 28 },
}

/** Køretøjet med holdets billede som passager. Billedet er én stor ramme, så det passer, uanset hvor mange der er på det. */
export function Vehicle({ kind, color, rolling, party, children }: { kind: Kind; color: string; rolling: boolean; party: boolean; children: ReactNode }) {
  return (
    <div className="relative" style={{ width: VEHICLE_W, height: VEHICLE_H }} data-vehicle={kind}>
      <motion.div className="absolute origin-bottom rounded-2xl" style={{ ...SEAT[kind], boxShadow: `0 0 0 6px ${INK}` }} animate={party && kind === 'cabriolet' ? { rotate: [-5, 5, -5] } : { rotate: rolling ? [-1.5, 1.5, -1.5] : 0 }} transition={{ duration: 0.5, repeat: Infinity, ease: 'easeInOut' }}>
        {children}
      </motion.div>
      <svg viewBox="0 0 600 400" className="absolute inset-0 overflow-visible">
        {kind === 'cabriolet' && <Cabriolet color={color} rolling={rolling} party={party} />}
        {kind === 'ladcykel' && <CargoBike color={color} rolling={rolling} />}
        {kind === 'knallert' && <Moped color={color} rolling={rolling} />}
        {kind === 'trehjuler' && <Tricycle color={color} rolling={rolling} />}
      </svg>
    </div>
  )
}

type Props = { color: string; rolling: boolean }

function Wheel({ x, r, rolling, hub = '#e5e7f0' }: { x: number; r: number; rolling: boolean; hub?: string }) {
  const y = 390 - r
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#241a38" {...line} />
      <motion.g animate={{ rotate: rolling ? 360 : 0 }} transition={rolling ? { duration: r / 110, repeat: Infinity, ease: 'linear' } : { duration: 0 }}>
        <circle cx={x} cy={y} r={r * 0.62} fill={hub} stroke={INK} strokeWidth={6} />
        <path d={`M${x - r * 0.6} ${y}H${x + r * 0.6}M${x} ${y - r * 0.6}V${y + r * 0.6}`} stroke={INK} strokeWidth={6} />
      </motion.g>
    </>
  )
}

function Cabriolet({ color, rolling, party }: Props & { party: boolean }) {
  return (
    <>
      {/* Champagnen i sin køler på bagsmækken */}
      <path d={party ? 'M66 252 V206 Q66 192 73 184 V166 H87 V184 Q94 192 94 206 V252Z' : 'M66 252 V206 Q66 192 73 184 V166 Q71 150 80 150 Q89 150 87 166 V184 Q94 192 94 206 V252Z'} fill="#1f9d55" {...line} strokeWidth={6} />
      <path d="M48 222 H112 L104 270 H56Z" fill="#dbe4f0" {...line} strokeWidth={7} />
      <path d="M396 262 L436 150 L452 154 L424 262Z" fill="#bff6ff" {...line} />
      <path d="M22 344 Q12 268 44 260 L138 252 Q150 268 168 268 H388 Q402 252 430 252 L540 268 Q590 276 590 312 L586 348 Q580 356 560 356 H40 Q26 356 22 344Z" fill={color} {...line} />
      <path d="M30 312 H588" stroke="#fff" strokeWidth={10} />
      <path d="M186 280 V346 M356 280 V346" stroke={INK} strokeWidth={6} />
      <path d="M318 292 H342" {...line} />
      <circle cx="562" cy="296" r="16" fill="#fff7c2" {...line} strokeWidth={6} />
      <rect x="18" y="286" width="24" height="30" rx="6" fill="#ff3b5c" {...line} strokeWidth={6} />
      <Wheel x={122} r={54} rolling={rolling} />
      <Wheel x={468} r={54} rolling={rolling} />
    </>
  )
}

function CargoBike({ color, rolling }: Props) {
  return (
    <>
      <path d="M104 322 L176 206 L236 322 Z M176 206 L300 300" fill="none" {...line} strokeWidth={20} />
      <path d="M104 322 L176 206 L236 322 Z M176 206 L300 300" fill="none" stroke="#e5e7f0" strokeWidth={8} />
      <path d="M176 210 L168 168 M134 166 H204" fill="none" {...line} strokeWidth={18} />
      <path d="M276 300 L262 142 L226 130" fill="none" {...line} strokeWidth={14} />
      <path d="M296 196 H584 L562 338 H318Z" fill={color} {...line} />
      <path d="M306 236 H578 M312 282 H570" stroke={INK} strokeWidth={5} />
      <Wheel x={104} r={66} rolling={rolling} />
      <Wheel x={440} r={48} rolling={rolling} />
      <circle cx="236" cy="322" r="20" fill={color} {...line} strokeWidth={7} />
    </>
  )
}

function Moped({ color, rolling }: Props) {
  return (
    <>
      <path d="M468 336 L414 128" fill="none" {...line} strokeWidth={22} />
      <path d="M468 336 L414 128" stroke="#dbe4f0" strokeWidth={9} />
      <path d="M414 134 L372 118" fill="none" {...line} strokeWidth={18} />
      <path d="M98 262 Q110 244 140 244 H372 Q384 306 408 306 L436 212 L462 214 L450 330 Q446 346 420 346 H214 Q190 296 98 304Z" fill={color} {...line} />
      <path d="M108 236 H376 Q386 252 366 258 H118 Q100 252 108 236Z" fill="#2a1a44" {...line} />
      <path d="M60 330 L210 322" fill="none" {...line} strokeWidth={24} />
      <path d="M62 330 L208 322" stroke="#aab4c6" strokeWidth={10} />
      <circle cx="446" cy="172" r="22" fill="#fff7c2" {...line} />
      <Wheel x={156} r={54} rolling={rolling} />
      <Wheel x={476} r={54} rolling={rolling} />
    </>
  )
}

function Tricycle({ color, rolling }: Props) {
  return (
    <>
      <path d="M150 340 L262 296 L436 262" fill="none" {...line} strokeWidth={34} />
      <path d="M150 340 L262 296 L436 262" fill="none" stroke={color} strokeWidth={17} strokeLinecap="round" />
      <path d="M118 256 H372 Q380 292 330 296 H170 Q116 294 118 256Z" fill="#ff8a3d" {...line} />
      <path d="M462 306 L422 150" fill="none" {...line} strokeWidth={30} />
      <path d="M462 306 L422 150" stroke={color} strokeWidth={14} strokeLinecap="round" />
      <path d="M384 142 L460 132" fill="none" {...line} strokeWidth={24} />
      {/* Frynser i styret */}
      {['#ff2bd6', '#ffe14d', '#00f0ff'].map((c, i) => (
        <motion.path key={c} d={`M388 146 Q${368 - i * 8} ${166 + i * 8} ${344 - i * 4} ${160 + i * 20}`} fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" animate={rolling ? { rotate: [-9, 9, -9] } : {}} transition={{ duration: 0.3 + i * 0.05, repeat: Infinity }} />
      ))}
      <circle cx="440" cy="122" r="14" fill="#ffe14d" {...line} strokeWidth={6} />
      <Wheel x={150} r={44} rolling={rolling} hub="#ffe14d" />
      <Wheel x={462} r={78} rolling={rolling} hub="#ffe14d" />
      <motion.path d="M438 276 L486 348" fill="none" {...line} strokeWidth={16} animate={{ rotate: rolling ? 360 : 0 }} transition={rolling ? { duration: 0.7, repeat: Infinity, ease: 'linear' } : { duration: 0 }} />
    </>
  )
}
