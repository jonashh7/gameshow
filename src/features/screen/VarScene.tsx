import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { useEffect, useState } from 'react'
import type { Verdict } from '../../core/varCheck'
import { startVarSound } from './sound'

const GREEN = '#39ff88'
const RED = '#ff3b5c'
const SKIN = '#e8a987'
const INK = '#0b0614'

/** Værtens nødknap mod brok: dommeren ser situationen igennem, til hosten trykker Medhold eller Afvist. */
export function VarScene({ verdict }: { verdict: Verdict | null }) {
  const present = useIsPresent()
  useEffect(() => (present ? startVarSound(verdict ?? 'tjek') : undefined), [verdict, present])
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#04140d] font-retro font-black" data-var={verdict ?? 'tjek'}>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 40%, #0f5a38 0%, #07301f 45%, #04100b 100%)' }} />
      <AnimatePresence mode="popLayout">{verdict ? <Ruling key={verdict} verdict={verdict} /> : <Check key="tjek" />}</AnimatePresence>
    </div>
  )
}

/** Teksterne følger stemmens manuskript først. Trækker det ud, kommer resten. */
const LINES = [
  'DER ER REGISTRERET BROK I STUEN',
  'DOMMEREN GENNEMGÅR NU SITUATIONEN',
  'DER TEGNES STREGER, INGEN FORSTÅR',
  'BROKKET MÅLES I DECIBEL',
  'DOMMEREN RINGER TIL SIN MOR',
]
const CAMERAS = [
  { name: 'KAMERA 1 · SOFAEN', zoom: 1, x: 0, y: 0 },
  { name: 'KAMERA 2 · TÆTTERE PÅ', zoom: 1.55, x: 0, y: 120 },
  { name: 'KAMERA 3 · KØLESKABET', zoom: 1.2, x: -90, y: 30 },
]
/** Én gennemspilning med tilbagespoling. */
const REPLAY = 4
const REWIND = 0.8 // så stor en del af turen, før der spoles

/** Her siger stemmen "Dommeren gennemgår nu situationen": VAR_VOICE_AT.tjek i sound.ts + 3,8 sekunder inde i filen. */
const LINE_2_AT = 4.8
const LINE_SECONDS = 4.2

function Check() {
  const [n, setN] = useState(0)
  const [line, setLine] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => setLine((x) => x + 1), (line === 0 ? LINE_2_AT : LINE_SECONDS) * 1000)
    return () => clearTimeout(timer)
  }, [line])
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), REPLAY * 1000)
    return () => clearInterval(id)
  }, [])
  const camera = CAMERAS[n % CAMERAS.length]
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <motion.div
        className="absolute top-[42px] left-[80px] flex items-center gap-8"
        initial={{ scale: 3.4, x: 390, y: 280, opacity: 0 }}
        animate={{ scale: [3.4, 2.6, 2.6, 1], x: [390, 503, 503, 0], y: [280, 330, 330, 0], opacity: 1 }}
        transition={{ duration: 1.7, times: [0, 0.15, 0.72, 1], ease: 'easeInOut', opacity: { duration: 0.1 } }}
        style={{ originX: 0, originY: 0, zIndex: 2 }}
      >
        <VarSign />
      </motion.div>
      <motion.div className="absolute top-[62px] left-[420px] text-[52px] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }}>
        DOMMEREN KIGGER
      </motion.div>

      <motion.div className="absolute inset-0" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.45, duration: 0.4 }}>
        <div className="absolute top-[180px] left-[80px] h-[690px] w-[1160px] overflow-hidden rounded-3xl border-[10px] border-[#0b0614] bg-[#241038] shadow-[0_0_70px_#39ff8866]">
          <div className="absolute inset-0" style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})` }}>
            <Situation lines={n % CAMERAS.length === 1} ring={n % CAMERAS.length === 2} />
          </div>
          {/* Tilbagespoling */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center text-[190px] text-white"
            style={{ background: 'repeating-linear-gradient(0deg, #ffffff38 0 6px, transparent 6px 26px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 1, 1] }}
            transition={{ duration: REPLAY, times: [0, REWIND, REWIND, 1], repeat: Infinity, ease: 'linear' }}
          >
            ◀◀
          </motion.div>
          <div className="absolute bottom-5 left-6 flex items-center gap-4 rounded-lg bg-black/75 px-5 py-2 text-[30px] text-white">
            <motion.span className="size-[22px] rounded-full" style={{ background: RED }} animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 1, repeat: Infinity }} />
            {camera.name}
          </div>
          <div className="absolute right-6 bottom-5 rounded-lg bg-black/75 px-5 py-2 text-[30px] text-neon-yellow">GENNEMSYN {n + 1}</div>
        </div>
        <Referee />
        <Meter />
        <div className="absolute inset-x-[80px] bottom-[50px] flex h-[110px] items-center justify-center rounded-2xl border-4 border-[#39ff88] bg-black/80">
          <AnimatePresence mode="wait">
            <motion.div key={line} className="text-[54px] whitespace-nowrap text-white" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -26 }} transition={{ duration: 0.2 }}>
              {LINES[line % LINES.length]}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}

const VarSign = () => <div className="rounded-2xl border-8 border-white bg-[#0b0614] px-8 py-1 text-[84px] leading-tight text-white shadow-[0_0_50px_#39ff88]">VAR</div>

/** Billedet, dommeren ser igen og igen: en gæst springer op af sofaen og brokker sig. */
function Situation({ lines, ring }: { lines: boolean; ring: boolean }) {
  // Frem i ro og mag, stå og råb, og så hurtigt baglæns.
  const loop = { duration: REPLAY, times: [0, 0.22, 0.36, 0.5, 0.64, REWIND, 0.97, 1], repeat: Infinity, ease: 'easeInOut' as const }
  const arm = (d: number) => ({ animate: { rotate: [0, 0, 150 * d, 105 * d, 155 * d, 110 * d, 0, 0] }, transition: loop })
  return (
    <svg viewBox="0 0 1140 670" className="h-full w-full">
      <rect width={1140} height={470} fill="#3b1a5e" />
      <rect y={470} width={1140} height={200} fill="#1c0b30" />
      {/* Vindue med fyrværkeri */}
      <rect x={80} y={90} width={250} height={210} rx={10} fill="#0b0b2e" stroke="#ffe14d" strokeWidth={8} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return <line key={i} x1={205 + Math.cos(a) * 22} y1={185 + Math.sin(a) * 22} x2={205 + Math.cos(a) * 66} y2={185 + Math.sin(a) * 66} stroke={i % 2 ? '#ff2bd6' : '#00f0ff'} strokeWidth={7} strokeLinecap="round" />
      })}
      {/* Køleskab */}
      <rect x={930} y={150} width={160} height={350} rx={14} fill="#cbd5e1" />
      <path d="M930 290H1090M950 200V260M950 320V400" stroke="#64748b" strokeWidth={8} strokeLinecap="round" />
      {/* Sofa */}
      <rect x={330} y={350} width={540} height={170} rx={40} fill="#be185d" />
      <rect x={300} y={410} width={90} height={150} rx={34} fill="#9d174d" />
      <rect x={810} y={410} width={90} height={150} rx={34} fill="#9d174d" />
      <rect x={370} y={470} width={460} height={80} rx={20} fill="#db2777" />
      {/* Den anden på sofaen, der bare drikker videre */}
      <g>
        <path d="M700 500C700 420 800 420 800 500Z" fill="#0e7490" />
        <circle cx={750} cy={385} r={42} fill="#c98a66" />
        <path d="M708 380C708 325 792 325 792 380C770 356 730 356 708 380Z" fill="#1f1300" />
        <path d="M728 392h14M760 392h14" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <path d="M740 412h20" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <path d="M800 420h34l-6 50h-22Z" fill="#fde68a" stroke="#fff" strokeWidth={4} />
      </g>
      {/* Brokkehovedet */}
      <motion.g animate={{ y: [60, 60, -70, -40, -80, -40, 60, 60] }} transition={loop}>
        <path d="M505 560V470M575 560V470" stroke="#1e3a8a" strokeWidth={40} strokeLinecap="round" />
        <motion.g style={{ transformOrigin: '478px 350px', transformBox: 'view-box' }} {...arm(1)}>
          <path d="M478 350L440 450" stroke={SKIN} strokeWidth={30} strokeLinecap="round" />
        </motion.g>
        <motion.g style={{ transformOrigin: '602px 350px', transformBox: 'view-box' }} {...arm(-1)}>
          <path d="M602 350L640 450" stroke={SKIN} strokeWidth={30} strokeLinecap="round" />
        </motion.g>
        <path d="M468 490V360Q468 320 510 320H570Q612 320 612 360V490Z" fill="#00c2d1" />
        <circle cx={540} cy={255} r={66} fill={SKIN} />
        <path d="M486 212L540 90L594 212Z" fill="#ffe14d" stroke="#ff2bd6" strokeWidth={8} />
        <circle cx={540} cy={88} r={16} fill="#ff2bd6" />
        <path d="M495 228L528 242M585 228L552 242" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <circle cx={518} cy={256} r={7} fill={INK} />
        <circle cx={562} cy={256} r={7} fill={INK} />
        <motion.ellipse cx={540} cy={290} rx={20} ry={17} fill="#5b1020" style={{ transformOrigin: '540px 290px', transformBox: 'view-box' }} animate={{ scaleY: [0.2, 0.2, 1, 0.5, 1.2, 0.5, 0.2, 0.2] }} transition={loop} />
      </motion.g>
      <motion.g style={{ transformOrigin: '660px 200px', transformBox: 'view-box' }} animate={{ scale: [0, 0, 1, 1.05, 1, 1.05, 0, 0] }} transition={loop}>
        <path d="M650 60H900Q925 60 925 85V165Q925 190 900 190H705L640 232L660 188Q628 186 628 165V85Q628 60 650 60Z" fill="#fff" />
        <text x={776} y={116} textAnchor="middle" fontSize={34} fill={INK}>DET TALTE</text>
        <text x={776} y={162} textAnchor="middle" fontSize={34} fill={INK}>DA IKKE!</text>
      </motion.g>
      {/* Dommerens streger */}
      {lines && (
        <g strokeWidth={6}>
          <motion.path d="M610 0L470 670" stroke={RED} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.6 }} />
          <motion.path d="M690 0L550 670" stroke="#00f0ff" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1, duration: 0.6 }} />
          <motion.path d="M180 380L980 330" stroke="#ffe14d" strokeDasharray="26 16" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} />
        </g>
      )}
      {ring && (
        <motion.circle cx={820} cy={445} r={72} fill="none" stroke="#ffe14d" strokeWidth={10} style={{ transformOrigin: '820px 445px', transformBox: 'view-box' }} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, duration: 0.5 }} />
      )}
    </svg>
  )
}

/** Dommeren foran skærmen, med fingeren på øresneglen. */
const Referee = () => (
  <svg viewBox="0 0 440 560" className="absolute top-[300px] left-[1270px] h-[570px] w-[448px]">
    <Body />
    <path d="M330 420C400 400 390 300 318 236" fill="none" stroke="#e6ff3d" strokeWidth={56} strokeLinecap="round" />
    <motion.g style={{ transformOrigin: '220px 300px', transformBox: 'view-box' }} animate={{ rotate: [-3, 3, -3] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
      <Head look={-12} />
      <path d="M150 190C150 80 290 80 290 190" fill="none" stroke={INK} strokeWidth={14} />
      <rect x={278} y={176} width={30} height={56} rx={13} fill={INK} />
    </motion.g>
    <circle cx={316} cy={226} r={26} fill={SKIN} />
  </svg>
)

function Body() {
  return (
    <>
      <path d="M50 560V430Q50 330 160 325H280Q390 330 390 430V560Z" fill="#e6ff3d" />
      <path d="M170 325L220 390L270 325Z" fill={INK} />
      <path d="M110 560V430M330 560V430" stroke={INK} strokeWidth={10} />
      <rect x={250} y={430} width={62} height={70} rx={6} fill={INK} />
      <text x={281} y={476} textAnchor="middle" fontSize={20} fill="#fff">VAR</text>
      {/* Fløjten */}
      <path d="M185 335Q200 430 222 440Q240 430 255 335" fill="none" stroke="#fff" strokeWidth={6} />
      <path d="M200 440h48v14h-14a18 18 0 1 1 -34 0Z" fill="#cbd5e1" />
    </>
  )
}

function Head({ look = 0, smile = 0 }: { look?: number; smile?: number }) {
  return (
    <>
      <rect x={192} y={270} width={56} height={76} rx={20} fill="#d0906f" />
      <path d="M150 190C150 90 290 90 290 190C290 260 262 304 220 304C178 304 150 260 150 190Z" fill={SKIN} />
      <path d="M146 190C140 80 300 80 294 190C284 150 262 138 220 138C178 138 156 150 146 190Z" fill="#3b2412" />
      <path d={`M${174 + look} 176h32M${234 + look} 176h32`} stroke="#3b2412" strokeWidth={10} strokeLinecap="round" />
      <circle cx={190 + look} cy={200} r={8} fill={INK} />
      <circle cx={250 + look} cy={200} r={8} fill={INK} />
      <path d={`M${220 + look} 206l-8 28h14`} fill="none" stroke="#b9765a" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${198 + look} 262Q${220 + look} ${262 + smile} ${242 + look} 262`} fill="none" stroke="#7a2a2a" strokeWidth={8} strokeLinecap="round" />
    </>
  )
}

/** Brokmåleren, der ligger og banker i toppen. */
function Meter() {
  return (
    <div className="absolute top-[180px] left-[1730px] h-[690px] w-[110px] rounded-3xl border-[8px] border-[#0b0614] bg-black/70">
      <div className="absolute inset-x-4 top-4 bottom-[80px] overflow-hidden rounded-xl" style={{ background: `linear-gradient(0deg, ${GREEN}, #ffe14d 55%, ${RED})` }}>
        <motion.div className="absolute inset-0 origin-top bg-[#0b0614]" animate={{ scaleY: [0.8, 0.8, 0.14, 0.26, 0.04, 0.2, 0.8, 0.8] }} transition={{ duration: REPLAY, times: [0, 0.22, 0.36, 0.5, 0.64, REWIND, 0.97, 1], repeat: Infinity }} />
      </div>
      <div className="absolute inset-x-0 bottom-5 text-center text-[24px] text-white">BROK</div>
    </div>
  )
}

const RULINGS = {
  medhold: { color: GREEN, dark: '#06281a', word: 'MEDHOLD!', what: 'PROTESTEN ER GODKENDT', small: [], hit: 0.6 },
  afvist: { color: RED, dark: '#26060f', word: 'AFVIST!', what: 'PROTESTEN ER AFVIST', small: ['Holdet bedes trække vejret dybt', 'og finde det gode humør frem.'], hit: 0.85 },
}

/** Afgørelsen: kortet ryger op samtidig med slaget i lyden (HIT i scripts/make-var-sounds.py). */
function Ruling({ verdict }: { verdict: Verdict }) {
  const { color, dark, word, what, small, hit } = RULINGS[verdict]
  const pop = { delay: hit, type: 'spring', stiffness: 260, damping: 15, opacity: { delay: hit, duration: 0.05 } } as const
  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <div className="absolute inset-0" style={{ background: dark }} />
      <motion.div className="absolute inset-0" style={{ background: `radial-gradient(circle at 26% 45%, ${color}bb, transparent 65%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.5] }} transition={{ delay: hit, duration: 1 }} />
      <div className="absolute top-[42px] right-[80px]">
        <VarSign />
      </div>
      <svg viewBox="0 0 640 900" className="absolute bottom-0 left-[60px] overflow-visible h-[1010px] w-[718px]">
        <g transform="translate(20 160) scale(1.32)">
          <Body />
          <Head smile={verdict === 'medhold' ? 22 : -16} />
        </g>
        {/* Armen med kortet */}
        <motion.g style={{ transformOrigin: '490px 660px', transformBox: 'view-box' }} initial={{ rotate: 150 }} animate={{ rotate: 0 }} transition={{ delay: hit - 0.14, type: 'spring', stiffness: 320, damping: 16 }}>
          <path d="M490 660L530 330" stroke="#e6ff3d" strokeWidth={76} strokeLinecap="round" />
          <circle cx={536} cy={270} r={42} fill={SKIN} />
          <g transform="rotate(8 540 140)">
            <rect x={460} y={20} width={160} height={225} rx={16} fill={color} stroke="#fff" strokeWidth={8} />
            {verdict === 'medhold' ? (
              <path d="M495 135L530 172L588 92" fill="none" stroke="#fff" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M500 90L580 175M580 90L500 175" stroke="#fff" strokeWidth={24} strokeLinecap="round" />
            )}
          </g>
          <path d="M505 255h70" stroke={SKIN} strokeWidth={24} strokeLinecap="round" />
        </motion.g>
      </svg>
      <div className="absolute top-[330px] left-[810px] w-[1050px] text-center">
        <motion.div className="text-[142px] leading-none whitespace-nowrap text-white" style={{ textShadow: `0 0 12px ${color}, 0 0 50px ${color}` }} initial={{ opacity: 0, scale: 2.4, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={pop}>
          {word}
        </motion.div>
        <motion.div className="mt-16 text-[54px] leading-tight whitespace-nowrap" style={{ color }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: hit + 0.7 }}>
          {what}
        </motion.div>
        {small.map((s, i) => (
          <motion.div key={s} className={`text-[42px] leading-snug text-white ${i === 0 ? 'mt-10' : ''}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: hit + 1.8 + i * 1.1 }}>
            {s}
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
