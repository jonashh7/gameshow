import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Verdict } from '../../core/varCheck'
import { startVarSound } from './sound'

const GREEN = '#39ff88'
const RED = '#ff3b5c'
const CYAN = '#00f0ff'
const PINK = '#ff2bd6'
const YELLOW = '#ffe14d'
const INK = '#0b0614'

/**
 * Værtens nødknap mod brok: VAR-rummet undersøger sagen, til hosten trykker Medhold eller Afvist.
 * Værten er selv dommeren, så der er med vilje ingen personer på skærmen.
 */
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

const VarSign = () => <div className="rounded-2xl border-8 border-white bg-[#0b0614] px-8 py-1 text-[84px] leading-tight text-white shadow-[0_0_50px_#39ff88]">VAR</div>

/** Teksten nederst. Skifter, når `id` skifter. */
const Caption = ({ id, color = GREEN, children }: { id: string | number; color?: string; children: ReactNode }) => (
  <div className="absolute inset-x-[80px] bottom-[50px] flex h-[110px] items-center justify-center rounded-2xl border-4 bg-black/80" style={{ borderColor: color }}>
    <AnimatePresence mode="wait">
      <motion.div key={id} className="text-[54px] whitespace-nowrap text-white" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -26 }} transition={{ duration: 0.12 }}>
        {children}
      </motion.div>
    </AnimatePresence>
  </div>
)

// ---------- Undersøgelsen ----------

/** De to første følger stemmen. Trækker det ud, kommer resten på skift. */
const STEPS = [
  { text: 'DER ER REGISTRERET BROK I STUEN', camera: 'OVERVÅGNING · STUEN', Picture: Radar },
  { text: 'DOMMEREN GENNEMGÅR NU SITUATIONEN', camera: 'GENTAGELSE · 0,25x', Picture: Replay },
  { text: 'DER TEGNES STREGER, INGEN FORSTÅR', camera: 'TEKNISK ANALYSE', Picture: Lines },
  { text: 'BROKKET MÅLES I DECIBEL', camera: 'BROKMÅLER', Picture: Gauge },
  { text: 'DER SLÅS OP I REGELBOGEN', camera: 'REGLERNE', Picture: Rules },
]
/** Her siger stemmen "brok i stuen": VAR_VOICE_AT.tjek i sound.ts + 2,7 sekunder inde i filen. */
const FOUND_AT = 3.7
/** Og her "Dommeren gennemgår nu situationen", 3,8 sekunder inde. */
const LINE_2_AT = 4.8
const STEP_SECONDS = 4.4
/** Så længe står VAR-skiltet alene. */
const SIGN = 1.45

function Check() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => setN((x) => (x + 1 === STEPS.length ? 1 : x + 1)), (n === 0 ? LINE_2_AT : STEP_SECONDS) * 1000)
    return () => clearTimeout(timer)
  }, [n])
  const { text, camera, Picture } = STEPS[n]
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <motion.div
        className="absolute top-[42px] left-[80px]"
        initial={{ scale: 3.4, x: 390, y: 280, opacity: 0 }}
        animate={{ scale: [3.4, 2.6, 2.6, 1], x: [390, 503, 503, 0], y: [280, 330, 330, 0], opacity: 1 }}
        transition={{ duration: 1.7, times: [0, 0.15, 0.72, 1], ease: 'easeInOut', opacity: { duration: 0.1 } }}
        style={{ originX: 0, originY: 0, zIndex: 2 }}
      >
        <VarSign />
      </motion.div>
      <motion.div className="absolute inset-x-[80px] top-[62px] flex items-center justify-between pl-[340px] text-[46px] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }}>
        SAGEN UNDERSØGES
        <span className="flex items-center gap-4 text-[32px]" style={{ color: YELLOW }}>
          <motion.span className="size-[24px] rounded-full" style={{ background: RED }} animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 1, repeat: Infinity }} />
          {camera}
        </span>
      </motion.div>

      <motion.div className="absolute inset-0" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: SIGN, duration: 0.4 }}>
        <div className="absolute inset-x-[80px] top-[180px] h-[690px] overflow-hidden rounded-3xl border-[10px] border-[#0b0614] bg-[#140a28] shadow-[0_0_70px_#39ff8866]">
          <div className="absolute inset-0" style={{ background: 'linear-gradient(#ffffff0d 2px, transparent 2px) 0 0 / 60px 60px, linear-gradient(90deg, #ffffff0d 2px, transparent 2px) 0 0 / 60px 60px' }} />
          <motion.div key={n} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <Picture />
          </motion.div>
        </div>
        <Caption id={n}>{text}</Caption>
      </motion.div>
    </motion.div>
  )
}

const Drawing = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 1740 670" className="absolute inset-0 h-full w-full">
    {children}
  </svg>
)

/** Stuen set fra oven. */
function Room() {
  return (
    <g fill="none" stroke={CYAN} strokeWidth={6} strokeLinejoin="round" fontSize={26}>
      <path d="M340 50H1400V620H980M860 620H340V50" strokeWidth={10} />
      <path d="M980 620A120 120 0 0 0 860 500V620" strokeWidth={4} strokeDasharray="12 10" />
      {/* Sofa */}
      <path d="M400 170H500V430H780V530H400Z" fill="#00f0ff22" />
      <path d="M400 300H500M590 430V530M690 430V530" />
      <text x={590} y={574} fill={CYAN} stroke="none" textAnchor="middle">SOFAEN</text>
      {/* Bord med glas */}
      <rect x={570} y={230} width={230} height={130} rx={20} fill="#00f0ff22" />
      <circle cx={620} cy={270} r={15} />
      <circle cx={690} cy={320} r={15} />
      <circle cx={750} cy={265} r={15} />
      {/* TV */}
      <rect x={560} y={66} width={330} height={26} fill={CYAN} />
      <text x={725} y={132} fill={CYAN} stroke="none" textAnchor="middle">STORSKÆRMEN</text>
      {/* Køleskab og spisebord */}
      <rect x={1270} y={66} width={114} height={114} rx={8} fill="#00f0ff22" />
      <text x={1326} y={220} fill={CYAN} stroke="none" textAnchor="middle">ØL</text>
      <circle cx={1150} cy={400} r={100} fill="#00f0ff22" />
      <text x={1150} y={409} fill={CYAN} stroke="none" textAnchor="middle">SNACKS</text>
    </g>
  )
}

/** Radaren leder i stuen og finder brokket, netop som stemmen siger det. */
function Radar() {
  const found = { delay: FOUND_AT, duration: 0.25 }
  return (
    <>
      <Drawing>
        <Room />
      </Drawing>
      <motion.div
        className="absolute rounded-full"
        style={{ left: -130, top: -665, width: 2000, height: 2000, background: `conic-gradient(transparent 0 78%, ${GREEN}88 100%)` }}
        animate={{ rotate: 360 }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
      />
      <Drawing>
        {[0, 0.5].map((d) => (
          <motion.circle key={d} cx={450} cy={380} r={90} fill="none" stroke={RED} strokeWidth={10} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0.2, 1.6], opacity: [1, 0] }} transition={{ delay: FOUND_AT + d, duration: 1, repeat: Infinity }} />
        ))}
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={found}>
          <circle cx={450} cy={380} r={30} fill={RED} />
          <path d="M480 370L870 300" stroke={RED} strokeWidth={8} />
          <rect x={860} y={235} width={420} height={120} rx={18} fill={RED} />
          <text x={1070} y={316} textAnchor="middle" fontSize={60} fill="#fff">BROK!</text>
        </motion.g>
      </Drawing>
    </>
  )
}

const BUBBLES = [
  { text: 'DET TALTE DA IKKE!', x: 60, y: 60, w: 860, size: 62, color: '#ffffff', times: [0, 0.03, 0.09, 0.74, 0.9, 1] },
  { text: 'VI SAGDE DET FØRST!', x: 760, y: 245, w: 900, size: 62, color: YELLOW, times: [0, 0.2, 0.26, 0.74, 0.84, 1] },
  { text: 'HALLO?!', x: 260, y: 300, w: 420, size: 66, color: PINK, times: [0, 0.38, 0.44, 0.74, 0.79, 1] },
]

/** Brokket i langsom gengivelse, spolet tilbage, så det kan ses igen. */
function Replay() {
  const once = { duration: STEP_SECONDS, ease: 'linear' as const }
  return (
    <>
      <Drawing>
        {Array.from({ length: 58 }, (_, i) => {
          const h = 30 + ((i * 47) % 90) * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.33)))
          return (
            <motion.rect key={i} x={i * 30 + 6} y={580 - h} width={18} height={h * 2} rx={9} fill={i % 3 === 0 ? CYAN : GREEN} animate={{ scaleY: [0.25, 1, 0.4, 0.9, 0.25] }} transition={{ duration: 0.8 + (i % 5) * 0.12, repeat: Infinity }} />
          )
        })}
        {BUBBLES.map((b) => (
          <motion.g key={b.text} initial={{ scale: 0 }} animate={{ scale: [0, 0, 1, 1.04, 0, 0] }} transition={{ ...once, times: b.times }}>
            <path d={`M${b.x + 60} ${b.y + 130}L${b.x + 90} ${b.y + 190}L${b.x + 150} ${b.y + 130}Z`} fill={b.color} />
            <rect x={b.x} y={b.y} width={b.w} height={140} rx={36} fill={b.color} />
            <text x={b.x + b.w / 2} y={b.y + 92} textAnchor="middle" fontSize={b.size} fill={INK}>
              {b.text}
            </text>
          </motion.g>
        ))}
      </Drawing>
      <motion.div
        className="absolute inset-0 flex items-center justify-center gap-8"
        style={{ background: 'repeating-linear-gradient(0deg, #ffffff38 0 6px, transparent 6px 26px)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 1, 0] }}
        transition={{ ...once, times: [0, 0.73, 0.74, 0.92, 0.93] }}
      >
        <Rewind />
        <Rewind />
      </motion.div>
    </>
  )
}

const Rewind = () => (
  <svg viewBox="0 0 100 100" className="size-[210px]">
    <path d="M90 6V94L10 50Z" fill="#fff" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
  </svg>
)

const LINES = [
  ['M300 640L900 20', RED], ['M420 640L1020 20', CYAN], ['M200 420L1540 300', YELLOW], ['M1326 120L450 380', PINK], ['M1150 400L620 270', GREEN],
  ['M250 90L1500 610', '#ffffff'], ['M725 80V640', RED], ['M700 300A160 160 0 1 1 860 460', YELLOW],
] as const
const NOTES = [
  { text: '47°', x: 960, y: 90, color: YELLOW, at: 1.2 },
  { text: 'OFFSIDE?', x: 1060, y: 560, color: RED, at: 1.9 },
  { text: '3,2 METER', x: 100, y: 330, color: CYAN, at: 2.4 },
  { text: '???', x: 1460, y: 420, color: PINK, at: 2.9 },
]

/** Streger og mål ud over hele stuen, uden at nogen bliver klogere. */
function Lines() {
  return (
    <Drawing>
      <g opacity={0.45}>
        <Room />
      </g>
      {LINES.map(([d, color], i) => (
        <motion.path key={d} d={d} fill="none" stroke={color} strokeWidth={9} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.35, duration: 0.45, opacity: { delay: 0.2 + i * 0.35, duration: 0.01 } }} />
      ))}
      {NOTES.map((n) => (
        <motion.g key={n.text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: n.at, duration: 0.1 }}>
          <rect x={n.x - 16} y={n.y - 50} width={n.text.length * 43 + 32} height={68} rx={12} fill={INK} stroke={n.color} strokeWidth={5} />
          <text x={n.x + (n.text.length * 43) / 2} y={n.y} textAnchor="middle" fontSize={46} fill={n.color}>
            {n.text}
          </text>
        </motion.g>
      ))}
    </Drawing>
  )
}

const LEVELS = [
  { text: 'PIP', color: GREEN },
  { text: 'BRUM', color: YELLOW },
  { text: 'BROK', color: '#ff8a3d' },
  { text: 'FODBOLDFAR', color: RED },
]
const at = (deg: number, r: number) => `${870 - Math.cos((deg * Math.PI) / 180) * r} ${590 - Math.sin((deg * Math.PI) / 180) * r}`

/** Nålen kravler op og ender helt i rødt. */
function Gauge() {
  return (
    <Drawing>
      {LEVELS.map((l, i) => {
        const [x, y] = at(i * 45 + 22.5, 515).split(' ').map(Number)
        return (
          <g key={l.text}>
            <path d={`M${at(i * 45 + 1.5, 430)}A430 430 0 0 1 ${at(i * 45 + 43.5, 430)}`} fill="none" stroke={l.color} strokeWidth={90} />
            <text x={x} y={y + 14} textAnchor={i < 2 ? 'end' : 'start'} fontSize={42} fill={l.color}>
              {l.text}
            </text>
          </g>
        )
      })}
      <motion.g initial={{ rotate: 4 }} animate={{ rotate: [4, 60, 42, 118, 95, 170, 162, 174, 164, 172] }} transition={{ duration: 3.6, ease: 'easeInOut' }}>
        {/* Motion drejer om figurens midte. Den usynlige cirkel lægger midten i nålens omdrejningspunkt. */}
        <circle cx={870} cy={590} r={370} fill="none" />
        <path d="M870 568L500 590L870 612Z" fill="#fff" />
      </motion.g>
      <circle cx={870} cy={590} r={42} fill="#fff" />
      <circle cx={870} cy={590} r={18} fill={INK} />
    </Drawing>
  )
}

const LAW = ['§ 1  Værten har altid ret.', '§ 2  Har værten ikke ret, gælder § 1.', '§ 3  Brok tæller ikke som point.']

/** Regelbogen, hvor det hele i forvejen er afgjort. */
function Rules() {
  return (
    <div className="absolute inset-x-[210px] top-[36px] bottom-[-40px] rounded-t-2xl bg-[#fff7e0] px-[80px] pt-[34px] text-[#0b0614] shadow-[0_0_60px_#000]">
      <div className="border-b-8 border-[#0b0614] pb-4 text-center text-[62px]">REGELBOGEN</div>
      {LAW.map((l, i) => (
        <motion.div key={l} className="relative mt-[44px] w-fit text-[45px] leading-tight whitespace-pre" initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.8, duration: 0.25 }}>
          {i === 0 && <motion.span className="absolute -inset-x-3 inset-y-0 origin-left" style={{ background: YELLOW }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2.7, duration: 0.5 }} />}
          <span className="relative">{l}</span>
        </motion.div>
      ))}
    </div>
  )
}

// ---------- Afgørelsen ----------

/** Tiderne følger stemmen: hvornår den siger "Protesten er", selve ordet (hit) og resten. Passer med VAR_VOICE_AT i sound.ts og scripts/make-var-sounds.py. */
const RULINGS = {
  medhold: { color: GREEN, ink: '#0a8f45', dark: '#06281a', word: 'GODKENDT', small: [], protest: 2.65, hit: 3.92 },
  afvist: {
    color: RED, ink: '#d3122f', dark: '#26060f', word: 'AFVIST', protest: 2.92, hit: 4.17,
    small: [{ text: 'Holdet bedes trække vejret dybt', at: 5.6 }, { text: 'og finde det gode humør frem.', at: 7.43 }],
  },
}
const CASE = [
  ['SAG', 'Brok i stuen'],
  ['BEVIS', '”Det talte da ikke!”'],
  ['DOMMER', 'Værten'],
]

/** Sagen ligger på bordet, lamperne blinker på skift, og på stemmens ord falder stemplet. Indtil da må intet på skærmen røbe afgørelsen. */
function Ruling({ verdict }: { verdict: Verdict }) {
  const { color, ink, dark, word, small, protest, hit } = RULINGS[verdict]
  const [phase, setPhase] = useState<'truffet' | 'protesten' | 'afgjort'>('truffet')
  useEffect(() => {
    const timers = [setTimeout(() => setPhase('protesten'), protest * 1000), setTimeout(() => setPhase('afgjort'), hit * 1000)]
    return () => timers.forEach(clearTimeout)
  }, [protest, hit])
  const decided = phase === 'afgjort'
  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      {decided && (
        <>
          <div className="absolute inset-0" style={{ background: dark }} />
          <motion.div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${color}cc, transparent 70%)` }} initial={{ opacity: 1 }} animate={{ opacity: 0.55 }} transition={{ duration: 0.9 }} />
        </>
      )}
      <div className="absolute top-[42px] left-[80px]">
        <VarSign />
      </div>
      <Lamp left={80} color={GREEN} mark="M26 52L43 69L75 33" state={decided ? verdict === 'medhold' : null} offset={0} />
      <Lamp left={1560} color={RED} mark="M30 30L70 70M70 30L30 70" state={decided ? verdict === 'afvist' : null} offset={0.4} />

      <motion.div
        className="absolute top-[36px] left-[430px] h-[850px] w-[1060px] rounded-xl bg-[#fff7e0] px-[70px] pt-[40px] text-[#0b0614] shadow-[0_30px_90px_#000c]"
        initial={{ y: 900, rotate: 3 }}
        animate={decided ? { y: [0, 26, -8, 0], rotate: [-1, 1.2, -1.6, -1] } : { y: 0, rotate: -1 }}
        transition={{ duration: decided ? 0.35 : 0.4, ease: 'easeOut' }}
      >
        <div className="border-b-8 border-[#0b0614] pb-4 text-center text-[64px] leading-tight">VAR-PROTOKOL</div>
        {CASE.map(([k, v]) => (
          <div key={k} className="mt-[26px] flex items-baseline gap-6 text-[40px] leading-tight whitespace-nowrap">
            <span className="w-[250px] opacity-50">{k}</span> {v}
          </div>
        ))}
        <div className="mt-[34px] h-[270px] rounded-xl border-4 border-dashed border-[#0b061466] px-5 pt-2 text-[28px] opacity-90">AFGØRELSE</div>
        {decided && (
          <motion.div
            className="absolute inset-x-0 top-[462px] flex justify-center"
            initial={{ scale: 2.6, rotate: -16, opacity: 0.4 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ duration: 0.12, ease: 'easeIn' }}
            data-stamp
          >
            <div className="rounded-2xl border-[14px] px-9 py-3 leading-none whitespace-nowrap" style={{ color: ink, borderColor: ink, fontSize: word.length > 6 ? 122 : 158 }}>
              {word}
            </div>
          </motion.div>
        )}
        <div className="absolute inset-x-0 bottom-[14px] text-center text-[37px] leading-tight">
          {small.map((s) => (
            <motion.div key={s.text} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: s.at }}>
              {s.text}
            </motion.div>
          ))}
        </div>
      </motion.div>

      <Caption id={phase} color={decided ? color : GREEN}>
        {phase === 'truffet' ? 'AFGØRELSEN ER TRUFFET' : phase === 'protesten' ? 'PROTESTEN ER…' : `PROTESTEN ER ${word}`}
      </Caption>
    </motion.div>
  )
}

/** De to lamper blinker lige meget, til afgørelsen falder. `state`: null = ikke afgjort. */
function Lamp({ left, color, mark, state, offset }: { left: number; color: string; mark: string; state: boolean | null; offset: number }) {
  return (
    <div className="absolute top-[330px] size-[280px]" style={{ left }}>
      <div className="absolute inset-0 rounded-full border-[12px] border-[#0b0614] bg-black/60" />
      <motion.div
        key={String(state)}
        className="absolute inset-0 rounded-full border-[12px] border-[#0b0614]"
        style={{ background: `radial-gradient(circle at 50% 38%, #fff, ${color} 45%)`, boxShadow: `0 0 90px ${color}` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: state === null ? [1, 1, 0, 0] : state ? 1 : 0, scale: state ? [1, 1.15, 1] : 1 }}
        transition={state === null ? { duration: 0.8, delay: offset, times: [0, 0.5, 0.501, 1], repeat: Infinity } : { duration: 0.2 }}
      />
      <svg viewBox="0 0 100 100" className="absolute inset-[40px]">
        <path d={mark} fill="none" stroke={state === false ? '#ffffff55' : '#fff'} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 3px ${INK})` }} />
      </svg>
    </div>
  )
}
