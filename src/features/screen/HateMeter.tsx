import { AnimatePresence, motion } from 'motion/react'

/**
 * Finalens billede: et had-o-meter, der stiger for hvert spørgsmål og sprænger ved det sidste.
 * Det må hverken røbe spørgsmål eller svar, så hold det fri af personer, titler og ting fra programmet.
 */
const LEVELS = [
  { label: 'LIDT SKUFFET', color: '#39ff88' },
  { label: 'IRRITERET', color: '#ffe14d' },
  { label: 'RIGTIG SUR', color: '#ff9d2e' },
  { label: 'RASENDE', color: '#ff5a3c' },
  { label: 'KAN IKKE MÅLES', color: '#ff2b4d' },
]
export const LAST_LEVEL = LEVELS.length - 1

const CX = 500
const CY = 500
const STEP = 180 / LEVELS.length
/** Vinklen fra lodret, i grader. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180
  return [CX + Math.sin(a) * r, CY - Math.cos(a) * r].map((n) => Math.round(n * 10) / 10).join(' ')
}
const segment = (i: number) => {
  const [a, b] = [-90 + i * STEP + 1.4, -90 + (i + 1) * STEP - 1.4]
  return `M${at(a, 420)}A420 420 0 0 1 ${at(b, 420)}L${at(b, 300)}A300 300 0 0 0 ${at(a, 300)}Z`
}

/** Når måleren sprænger: hvor langt hvert felt ryger ud, og hvor meget det drejer. */
const BLAST = [[14, -5], [26, 7], [40, -9], [58, 12], [84, 24]]
const CRACKS = ['M500 500L440 400L462 330L418 268', 'M500 500L575 420L560 352L622 300', 'M440 400L372 392L330 430', 'M575 420L648 426L690 392']

const spring = 'transform 0.8s cubic-bezier(0.3, 1.8, 0.5, 1)'
/** Drejepunktet følger tegningens egne koordinater. */
const pivot = { transformBox: 'view-box', transformOrigin: `${CX}px ${CY}px` } as const

/** `level` er -1, før måleren har rørt sig. `jolt` tæller op, hver gang den får et slag. */
export function HateMeter({ level, jolt }: { level: number; jolt: number }) {
  const now = LEVELS[Math.max(0, level)]
  const burst = level >= LAST_LEVEL
  const needle = level < 0 ? -88 : burst ? 82 : -90 + (level + 0.5) * STEP
  return (
    <motion.div key={jolt} initial={false} animate={jolt > 0 ? { x: [0, -26, 22, -14, 8, 0] } : undefined} transition={{ duration: 0.45 }}>
      <svg viewBox="0 0 1000 760" className="w-full overflow-visible" data-level={level}>
        <defs>
          <radialGradient id="meter-glow">
            <stop offset="0" stopColor={now.color} stopOpacity={0.6} />
            <stop offset="1" stopColor={now.color} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="meter-face" cy="0.9" r="0.95">
            <stop offset="0" stopColor="#3a1160" />
            <stop offset="1" stopColor="#0b0614" />
          </radialGradient>
        </defs>
        <circle cx={CX} cy={390} r={620} fill="url(#meter-glow)" opacity={0.35 + Math.max(0, level) * 0.16} />

        {burst && <Burst />}
        {level >= 3 && <Smoke />}

        <g className={level >= 3 ? 'meter-rattle' : undefined} style={pivot}>
          <path d={`M${CX - 455} ${CY + 34}A455 455 0 0 1 ${CX + 455} ${CY + 34}Z`} fill="url(#meter-face)" stroke="#a855f7" strokeWidth={8} strokeLinejoin="round" />
          {LEVELS.map((l, i) => {
            const lit = i <= level
            const mid = ((-90 + (i + 0.5) * STEP) * Math.PI) / 180
            const [out, turn] = burst ? BLAST[i] : [0, 0]
            return (
              <g key={l.label} style={{ transform: `translate(${Math.sin(mid) * out}px, ${-Math.cos(mid) * out}px)`, transition: spring }}>
                <path
                  d={segment(i)}
                  fill={l.color}
                  stroke={l.color}
                  strokeWidth={lit ? 14 : 3}
                  strokeOpacity={lit ? 0.35 : 0.5}
                  fillOpacity={lit ? 1 : 0.13}
                  style={{ transform: `rotate(${turn}deg)`, transformBox: 'fill-box', transformOrigin: 'center', transition: `${spring}, fill-opacity 0.3s` }}
                />
              </g>
            )
          })}
          {Array.from({ length: 31 }, (_, i) => -90 + i * 6).map((d) => (
            <path key={d} d={`M${at(d, 284)}L${at(d, d % 30 === 0 ? 248 : 266)}`} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={d % 30 === 0 ? 7 : 4} strokeLinecap="round" />
          ))}
          {burst &&
            CRACKS.map((d) => (
              <g key={d} fill="none" strokeLinejoin="round" strokeLinecap="round">
                <path d={d} stroke="#00f0ff" strokeOpacity={0.35} strokeWidth={14} />
                <path d={d} stroke="#ffffff" strokeWidth={5} />
              </g>
            ))}

          <g style={{ ...pivot, transform: `rotate(${needle}deg)`, transition: 'transform 1.1s cubic-bezier(0.3, 1.7, 0.45, 1)' }}>
            <g className="meter-needle" style={{ ...pivot, ['--swing' as string]: `${1 + Math.max(0, level) * 0.9}deg`, animationDuration: `${1.5 - Math.max(0, level) * 0.32}s` }}>
              <path d={burst ? `M${CX - 17} ${CY}L${CX - 7} 330L470 262L494 150L520 268L${CX + 9} 334L${CX + 17} ${CY}Z` : `M${CX - 17} ${CY}L${CX} 118L${CX + 17} ${CY}Z`} fill="#ffffff" stroke="#ff2bd6" strokeWidth={7} strokeLinejoin="round" />
            </g>
          </g>
          <circle cx={CX} cy={CY} r={46} fill="#0b0614" stroke="#ff2bd6" strokeWidth={9} />
          <circle cx={CX} cy={CY} r={17} fill={now.color} />
        </g>

        <text x={CX} y={596} textAnchor="middle" className="font-retro" fontSize={44} fontWeight={900} letterSpacing={14} fill="#ffffff" stroke="#0b0614" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">
          HAD-O-METER
        </text>
        <AnimatePresence mode="wait">
          {level >= 0 && (
            <motion.text
              key={level}
              x={CX}
              y={692}
              textAnchor="middle"
              className="font-retro"
              fontSize={now.label.length > 12 ? 76 : 82}
              fontWeight={900}
              fill={burst ? '#ffffff' : now.color}
              stroke="#0b0614"
              strokeWidth={26}
              strokeLinejoin="round"
              paintOrder="stroke"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 14 }}
            >
              {now.label}
            </motion.text>
          )}
        </AnimatePresence>
      </svg>
    </motion.div>
  )
}

/** Eksplosionen bag måleren og stumperne, der flyver ud. */
function Burst() {
  const star = Array.from({ length: 36 }, (_, i) => at(i * 10, i % 2 ? 400 : i % 4 ? 560 : 640)).join('L')
  const inner = Array.from({ length: 36 }, (_, i) => at(i * 10 + 5, i % 2 ? 380 : i % 4 ? 480 : 540)).join('L')
  return (
    <>
      <motion.g initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 190, damping: 11 }}>
        <motion.g animate={{ scale: [1, 1.035, 1] }} transition={{ duration: 0.5, repeat: Infinity }}>
          <path d={`M${star}Z`} fill="#ff4d1f" fillOpacity={0.85} />
          <path d={`M${inner}Z`} fill="#ffc23d" fillOpacity={0.9} />
        </motion.g>
      </motion.g>
      {[-78, -52, -20, 16, 44, 70].map((deg, i) => {
        const a = (deg * Math.PI) / 180
        return (
          <motion.rect
            key={deg}
            x={CX - 14}
            y={CY - 14}
            width={28}
            height={20 + (i % 3) * 10}
            rx={5}
            fill={i % 2 ? '#ff2bd6' : '#00f0ff'}
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{ x: Math.sin(a) * (590 + (i % 3) * 30), y: -Math.cos(a) * (540 + (i % 2) * 40), rotate: 300 + i * 70 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}

function Smoke() {
  return [230, 420, 600, 770].map((x, i) => (
    <motion.circle
      key={x}
      cx={x}
      cy={130 + Math.abs(x - 500) * 0.4}
      r={34}
      fill="#b9adc9"
      initial={{ opacity: 0 }}
      animate={{ y: [0, -170], x: [0, i % 2 ? 40 : -30], scale: [0.5, 2], opacity: [0, 0.4, 0] }}
      transition={{ duration: 2.8, delay: i * 0.7, repeat: Infinity, ease: 'easeOut' }}
    />
  ))
}
