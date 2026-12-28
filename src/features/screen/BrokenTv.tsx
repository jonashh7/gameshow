import { motion } from 'motion/react'

/**
 * Finalens billede: et fjernsyn med et hjerte på skærmen. "Alle elsker" bliver til "Alle hader", ét slag ad gangen.
 * Det må hverken røbe spørgsmål eller svar, så hold det fri af personer, titler og ting fra programmet.
 */
export const LAST_STAGE = 4

const HEART = 'M0 130C-190 20-165-120-72-120C-28-120 0-92 0-62C0-92 28-120 72-120C165-120 190 20 0 130Z'
const SEAM = 'L-20-28L16 4L-16 40L14 74L0 130'
const LEFT = `M0-62${SEAM}C-190 20-165-120-72-120C-28-120 0-92 0-62Z`
const RIGHT = `M0-62${SEAM}C190 20 165-120 72-120C28-120 0-92 0-62Z`
const SMALL_HEART = 'M0 22C-32 3-28-20-12-20C-5-20 0-15 0-10C0-15 5-20 12-20C28-20 32 3 0 22Z'

/** Ét trin pr. slag: hjertets farve, hvor langt halvdelene er gledet fra hinanden, og hvor skævt fjernsynet står. */
const LOOK = [
  { heart: '#ff2bd6', glow: '#ff2bd6', gap: 0, turn: 0, tilt: 0, crack: 0 },
  { heart: '#ff2b9a', glow: '#ff2bd6', gap: 0, turn: 0, tilt: 1, crack: 0.5 },
  { heart: '#ff2b5e', glow: '#ff4d6d', gap: 7, turn: 3, tilt: -2, crack: 1 },
  { heart: '#c21f45', glow: '#ff4d6d', gap: 38, turn: 11, tilt: 4, crack: 1 },
  { heart: '#4a1228', glow: '#ff3b1f', gap: 62, turn: 20, tilt: -7, crack: 1 },
]

/** Revner i glasset. Hver hører til det trin, hvor den dukker op. */
const GLASS: [number, string][] = [
  [1, 'M250 250L305 300L290 345L350 372'],
  [2, 'M750 235L690 300L712 352L640 398M690 300L625 282'],
  [2, 'M290 345L252 392'],
  [3, 'M770 570L690 520L640 545L590 505M690 520L700 455'],
  [3, 'M350 372L372 452L330 505'],
  [4, 'M240 575L322 520L395 560L430 610M500 225L478 290L520 330L498 372'],
]

/** De små hjerter rundt om. De går i stykker to ad gangen. */
const FLOAT = [
  [95, 250, 1.5], [990, 215, 1.3], [60, 480, 1.1], [1000, 450, 1.5], [165, 90, 1.1], [840, 70, 1.2], [90, 670, 1.4], [985, 670, 1.1],
] as const

/** Almindelig CSS, fordi drejepunktet skal følge tegningens egne koordinater. Kurven skyder lidt over og falder på plads. */
const settle = (transform: string, origin: string) => ({ transform, transformBox: 'view-box', transformOrigin: origin, transition: 'transform 0.6s cubic-bezier(0.3, 1.9, 0.5, 1)' }) as const

/** `jolt` tæller op, hver gang fjernsynet får et slag. */
export function BrokenTv({ stage, jolt }: { stage: number; jolt: number }) {
  const look = LOOK[stage]
  const bang = stage >= 3
  return (
    <motion.div key={jolt} initial={false} animate={jolt > 0 ? { x: [0, -34, 30, -20, 12, 0], rotate: [0, -2, 2, -1, 0] } : undefined} transition={{ duration: 0.5 }}>
      <svg viewBox="0 0 1000 830" className="w-full overflow-visible" data-tv-stage={stage}>
        <defs>
          <radialGradient id="tv-glow">
            <stop offset="0" stopColor={look.glow} stopOpacity={0.55} />
            <stop offset="1" stopColor={look.glow} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="tv-glass" cy="0.4">
            <stop offset="0" stopColor={stage >= 4 ? '#3a0d12' : '#4a1470'} />
            <stop offset="1" stopColor="#0b0614" />
          </radialGradient>
          <linearGradient id="tv-case" x2="0" y2="1">
            <stop offset="0" stopColor={bang ? '#3b2447' : '#5a2a86'} />
            <stop offset="1" stopColor="#1c0b30" />
          </linearGradient>
          <clipPath id="tv-screen">
            <rect x="225" y="205" width="560" height="420" rx="54" />
          </clipPath>
        </defs>
        <ellipse cx="500" cy="430" rx="620" ry="470" fill="url(#tv-glow)" />

        {FLOAT.map(([x, y, size], i) => {
          const broken = i < stage * 2
          return (
            <motion.g key={i} animate={{ y: broken ? [0, 12, 0] : [0, -26, 0] }} transition={{ duration: 3 + (i % 4) * 0.6, repeat: Infinity, ease: 'easeInOut' }}>
              <g transform={`translate(${x} ${y}) scale(${size}) rotate(${broken ? 24 : i % 2 ? 9 : -9})`}>
                <path d={SMALL_HEART} fill={broken ? '#241331' : '#ff2bd6'} stroke={broken ? '#7a5a92' : '#ffd6f6'} strokeWidth={2.5} />
                {broken && <path d="M0-10L-5-2L5 5L-3 12L0 22" fill="none" stroke="#c9a9e0" strokeWidth={3} />}
              </g>
            </motion.g>
          )
        })}

        <g style={settle(`rotate(${look.tilt}deg)`, '500px 700px')}>
          {/* Antenner */}
          <g fill="none" stroke="#b9a5d6" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round">
            <path d={stage >= 1 ? 'M480 160L400 95L345 125' : 'M480 160L350 25'} />
            <path d={bang ? 'M520 160L575 110L560 70L640 82' : 'M520 160L650 20'} />
          </g>
          <circle cx={stage >= 1 ? 345 : 350} cy={stage >= 1 ? 125 : 25} r={15} fill="#00f0ff" />
          {stage < 4 && <circle cx={bang ? 640 : 650} cy={bang ? 82 : 20} r={15} fill="#00f0ff" />}

          {/* Ben og kasse */}
          <path d="M290 700L250 790M710 700L750 790" stroke="#8a6bb0" strokeWidth={22} strokeLinecap="round" />
          <rect x="170" y="155" width="760" height="555" rx="70" fill="url(#tv-case)" stroke="#00f0ff" strokeWidth={7} />
          <rect x="225" y="205" width="560" height="420" rx="54" fill="url(#tv-glass)" />

          <g clipPath="url(#tv-screen)">
            {/* Forstyrrelser på billedet */}
            {stage >= 2 &&
              Array.from({ length: stage * 2 }, (_, i) => (
                <motion.rect
                  key={i}
                  x={225}
                  y={225 + ((i * 97) % 385)}
                  width={560}
                  height={6 + ((i * 7) % 15)}
                  fill={i % 2 ? '#00f0ff' : '#ffffff'}
                  animate={{ opacity: [0.05, 0.32, 0.08, 0.22, 0.05], x: [0, i % 2 ? 24 : -24, 0] }}
                  transition={{ duration: 0.9 + (i % 3) * 0.35, repeat: Infinity }}
                />
              ))}

            <g transform="translate(505 412)">
              <motion.g animate={{ scale: stage >= 4 ? 1 : [1, 1.07, 1, 1.04, 1] }} transition={{ duration: 1.5 - stage * 0.2, repeat: Infinity }}>
                {stage < 2 && <path d={HEART} fill={look.heart} stroke={look.glow} strokeOpacity={0.35} strokeWidth={26} strokeLinejoin="round" />}
                {[-1, 1].map((side) => (
                  <g key={side} style={settle(`translateX(${side * look.gap}px) rotate(${side * look.turn}deg)`, '0px 130px')}>
                    <path d={side < 0 ? LEFT : RIGHT} fill={look.heart} stroke={stage < 2 ? 'none' : '#ffb3c6'} strokeWidth={6} strokeLinejoin="round" />
                    <Eye side={side} stage={stage} />
                  </g>
                ))}
                {stage < 2 && <path d={HEART} fill="none" stroke="#ffd6f6" strokeWidth={7} />}
                {stage === 1 && <path d={`M0-62${SEAM}`} fill="none" stroke="#2a0620" strokeWidth={9} strokeLinejoin="round" pathLength={1} strokeDasharray={`${look.crack} 1`} />}
                {stage === 0 && <path d="M-34 24Q0 62 34 24" fill="none" stroke="#2a0620" strokeWidth={11} strokeLinecap="round" />}
                {stage === 1 && <path d="M-32 40H32" stroke="#2a0620" strokeWidth={11} strokeLinecap="round" />}
                {stage === 2 && (
                  <g transform="translate(0 62) rotate(-14)">
                    <rect x="-62" y="-19" width="124" height="38" rx="19" fill="#ffd9a8" stroke="#a86b32" strokeWidth={4} />
                    <rect x="-20" y="-19" width="40" height="38" fill="#f0b878" />
                  </g>
                )}
              </motion.g>
            </g>
          </g>

          {/* Revner i glasset */}
          {GLASS.filter(([from]) => stage >= from).map(([, d]) => (
            <g key={d} fill="none" strokeLinejoin="round" strokeLinecap="round">
              <path d={d} stroke="#00f0ff" strokeOpacity={0.3} strokeWidth={13} />
              <path d={d} stroke="#ffffff" strokeWidth={4.5} />
            </g>
          ))}
          <rect x="225" y="205" width="560" height="420" rx="54" fill="none" stroke="#0b0614" strokeWidth={12} />

          {/* Knapper. Den ene falder af. */}
          <circle cx="858" cy="290" r="32" fill="#ffe14d" stroke="#0b0614" strokeWidth={6} />
          {bang ? (
            <>
              <path d="M858 390Q900 440 866 500" fill="none" stroke="#b9a5d6" strokeWidth={6} />
              <circle cx="866" cy="526" r="32" fill="#ffe14d" stroke="#0b0614" strokeWidth={6} />
            </>
          ) : (
            <circle cx="858" cy="390" r="32" fill="#ffe14d" stroke="#0b0614" strokeWidth={6} />
          )}
          <path d="M832 590H884M832 615H884M832 640H884" stroke="#0b0614" strokeWidth={9} strokeLinecap="round" />

          {bang && <Smoke x={710} />}
          {stage >= 4 && [300, 470, 640].map((x, i) => <Flame key={x} x={x} delay={i * 0.17} size={i === 1 ? 1.25 : 1} />)}
        </g>
      </svg>
    </motion.div>
  )
}

/** Glad, bekymret, ked af det og til sidst gal. */
function Eye({ side, stage }: { side: number; stage: number }) {
  const x = side * 62
  const ink = stage >= 4 ? '#ff5a3c' : '#2a0620'
  return (
    <>
      <ellipse cx={x} cy={-34} rx={stage >= 4 ? 17 : 14} ry={stage === 0 ? 21 : stage >= 4 ? 11 : 17} fill={ink} />
      {stage >= 1 && stage < 4 && <path d={`M${x - side * 26}-72L${x + side * 22}-60`} stroke={ink} strokeWidth={9} strokeLinecap="round" />}
      {stage >= 4 && <path d={`M${x - side * 34}-48L${x + side * 28}-78`} stroke={ink} strokeWidth={13} strokeLinecap="round" />}
      {stage === 3 && <path d={`M${x}-8q-15 26 0 34q15-8 0-34Z`} fill="#7fe9ff" />}
    </>
  )
}

function Smoke({ x }: { x: number }) {
  return [0, 1, 2].map((i) => (
    <motion.circle
      key={i}
      cx={x + i * 12}
      cy={150}
      r={30}
      fill="#a79ab8"
      initial={{ opacity: 0 }}
      animate={{ y: [0, -170], x: [0, i % 2 ? 34 : -26], scale: [0.5, 1.9], opacity: [0, 0.45, 0] }}
      transition={{ duration: 3, delay: i, repeat: Infinity, ease: 'easeOut' }}
    />
  ))
}

function Flame({ x, delay, size }: { x: number; delay: number; size: number }) {
  return (
    <g transform={`translate(${x} 162) scale(${size})`}>
      <motion.g animate={{ scaleY: [1, 1.22, 0.92, 1.14, 1], skewX: [0, 5, -4, 3, 0] }} transition={{ duration: 0.8, delay, repeat: Infinity }} style={{ originY: 1 }}>
        <path d="M-52 0C-72-52-22-72-26-132C14-104 6-84 24-66C32-78 32-88 30-98C66-62 66-24 50 0Z" fill="#ff6a1f" />
        <path d="M-26 0C-36-30-8-42-8-74C16-52 34-26 24 0Z" fill="#ffe14d" />
      </motion.g>
    </g>
  )
}
