import { motion, useAnimate } from 'motion/react'
import { memo, useEffect, useState, type ReactNode } from 'react'
import { NEWS } from '../../core/music'
import { useSongTime } from './useSongTime'

export const NEWS_SRC = `${import.meta.env.BASE_URL}audio/breaking.mp3`

/** Jinglen slår ind efter støjen. Samme tal som STATIC i scripts/make-news.py. */
const STING = 0.5
/** Efter så mange sekunder dækker nyheden hele skærmen. */
export const NEWS_COVERS = 0.6

const RED = '#d90429'
const [, SAVINGS, NEON, SONGS, BUZZERS, SOUND, PRIZE] = NEWS.lines.map((l) => l.at)
/** Den røde forside viger for studiet, lige før første nyhed. */
const STUDIO = SAVINGS - 0.5

const HEADLINES = [
  { at: STUDIO, text: 'Nytårsquiz ramt af besparelser' },
  { at: NEON, text: 'Hele budgettet er brugt på neonlys' },
  { at: SONGS, text: 'Også dårlige introsange fik penge' },
  { at: BUZZERS, text: 'Ikke råd til lydeffekter på buzzerne' },
  { at: SOUND, text: 'Deltagerne må selv sige lyden' },
  { at: PRIZE, text: 'Den bedste lyd belønnes med ét point' },
]
const TICKER = ['Neonlysene var på tilbud', 'Det var introsangene ikke', 'Værten afviser at vise regnskabet', 'Champagnen er ikke berørt af besparelserne', 'Eksperter kalder budgettet ”meget lyserødt”', 'Buzzere kan afhentes, når de er betalt']

/** Falsk nyhedsudsendelse, der bryder ind i rundens intro. Bliver stående med det sidste billede, til hosten går videre. */
export function BreakingNews({ startedAt }: { startedAt: number }) {
  const { t, blocked } = useSongTime(NEWS_SRC, startedAt, NEWS.seconds, false, true)
  // Genindlæses skærmen senere, vises slutbilledet uden den røde forside.
  const [late] = useState(() => Date.now() - startedAt > STUDIO * 1000)
  const [scope, animate] = useAnimate()
  const sting = t >= STING
  useEffect(() => {
    if (sting && !late && scope.current) void animate(scope.current, { x: [0, -24, 18, -8, 0], y: [0, 12, -10, 4, 0] }, { duration: 0.4 })
  }, [sting, late, animate, scope])

  if (t < 0) return null
  const headline = HEADLINES.findLast((h) => t >= h.at) ?? HEADLINES[0]
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#050b1f] font-sans" data-news>
      {!sting && <Static />}
      {sting && (
        <div ref={scope} className="absolute inset-0 bg-[#050b1f]">
          {t >= STUDIO - 0.2 && (
            <>
              <Studio />
              <Picture t={t} />
              <LowerThird headline={headline.text} />
            </>
          )}
          {!late && t < STUDIO + 0.8 && <Front leaving={t >= STUDIO} />}
        </div>
      )}
      {blocked && <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 text-[28px] text-white">Lyd blokeret: klik på skærmen</div>}
    </div>
  )
}

/** Sendingen brydes: striber i forkerte farver, der hopper. */
const Static = memo(() => (
  <div className="absolute inset-0 bg-black">
    {Array.from({ length: 18 }, (_, i) => (
      <motion.div
        key={i}
        className="absolute left-[-20%] w-[140%]"
        style={{ top: i * 60, height: 60, background: ['#fff', '#111', '#00f0ff', '#222', '#ff2bd6', '#777', '#000'][(i * 5) % 7] }}
        animate={{ x: [0, ((i * 137) % 300) - 150, ((i * 71) % 240) - 120, 0], opacity: [1, 0.3, 0.9, 0.5] }}
        transition={{ duration: 0.13 + (i % 3) * 0.04, repeat: Infinity, ease: 'linear' }}
      />
    ))}
  </div>
))

/** Den røde forside: ordene hamres ind på jinglens slag. To halvdele glider fra hinanden, når studiet kommer frem. */
const Front = memo(({ leaving }: { leaving: boolean }) => (
  <>
    {[-1, 1].map((side) => (
      <motion.div
        key={side}
        className="absolute inset-x-0 h-1/2 overflow-hidden"
        style={{ top: side < 0 ? 0 : '50%', background: `linear-gradient(${side < 0 ? 0 : 180}deg, ${RED}, #6d0015)` }}
        initial={{ y: 0 }}
        animate={{ y: leaving ? side * 560 : 0 }}
        transition={{ duration: 0.45, ease: 'easeIn' }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute top-[-100px] h-[760px] w-[220px] bg-white/8"
            style={{ skewX: -24 }}
            initial={{ x: -500 }}
            animate={{ x: 2300 }}
            transition={{ duration: 2.2, delay: i * 0.6, repeat: Infinity, ease: 'linear' }}
          />
        ))}
        <div className="absolute inset-x-0 text-center text-[270px] leading-[540px] font-extrabold tracking-tight text-white" style={side < 0 ? { top: 40 } : { bottom: 40 }}>
          <motion.div initial={{ scale: 2.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: side < 0 ? 0 : 1, duration: 0.18, ease: 'easeIn' }}>
            {side < 0 ? 'BREAKING' : 'NEWS'}
          </motion.div>
        </div>
      </motion.div>
    ))}
    <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.35 }} />
  </>
))

/** Baggrunden i studiet. Kun lysstriberne bevæger sig. */
const Studio = memo(() => (
  <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 35%, #1d3f8f 0%, #0b1a45 50%, #050b1f 100%)' }}>
    {[0, 1, 2, 3].map((i) => (
      <motion.div
        key={i}
        className="absolute top-[-100px] h-[1300px] bg-white/4"
        style={{ width: 120 + i * 70, skewX: -24 }}
        initial={{ x: -700 }}
        animate={{ x: 2500 }}
        transition={{ duration: 13 + i * 4, delay: -i * 5, repeat: Infinity, ease: 'linear' }}
      />
    ))}
    <div className="absolute top-[50px] left-[70px] flex items-center gap-5 text-[40px] leading-none font-extrabold text-white">
      <span className="flex items-center gap-4 px-6 py-4" style={{ background: RED }}>
        <motion.span className="size-5 rounded-full bg-white" animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
        LIVE
      </span>
      <span>Fra stuen</span>
    </div>
  </div>
))

/** Rød etiket, overskrift og rullende tekst i bunden. */
function LowerThird({ headline }: { headline: string }) {
  return (
    <motion.div className="absolute inset-x-0 bottom-0" initial={{ y: 400 }} animate={{ y: 0 }} transition={{ delay: 0.35, duration: 0.45, ease: 'easeOut' }}>
      <div className="inline-block px-[70px] py-4 text-[44px] leading-none font-extrabold text-white" style={{ background: RED }}>
        BREAKING NEWS
      </div>
      <div className="h-[170px] overflow-hidden bg-white px-[70px]">
        <motion.div key={headline} className="text-[88px] leading-[166px] font-extrabold tracking-tight whitespace-nowrap text-[#0b1a45]" initial={{ y: 170 }} animate={{ y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
          {headline}
        </motion.div>
      </div>
      <Ticker />
    </motion.div>
  )
}

const Ticker = memo(() => (
  <div className="h-[84px] overflow-hidden bg-[#0b1a45]">
    {/* To ens stykker efter hinanden, så rullet kan begynde forfra, uden at det ses. */}
    <motion.div className="flex w-max text-[40px] leading-[84px] font-semibold whitespace-nowrap text-white" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
      {[0, 1].map((copy) => (
        <div key={copy}>
          {TICKER.map((text) => (
            <span key={text} className="mr-[60px]">
              <span className="mr-[60px] inline-block size-4 -translate-y-2" style={{ background: RED }} />
              {text}
            </span>
          ))}
        </div>
      ))}
    </motion.div>
  </div>
))

/** Billedet til den sætning, der læses op. */
function Picture({ t }: { t: number }) {
  if (t >= PRIZE) return <Shown key="point"><Medal /></Shown>
  if (t >= SOUND) return <Shown key="lyd"><Mouth /></Shown>
  if (t >= NEON) return <Shown key="budget"><Budget t={t} /></Shown>
  return <Shown key="graf"><Crash /></Shown>
}

const Shown = ({ children }: { children: ReactNode }) => (
  <motion.div className="absolute inset-x-0 top-[130px] flex h-[600px] items-center justify-center" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
    {children}
  </motion.div>
)

const DROP = 'M90 90 L290 140 L430 100 L640 230 L780 190 L1010 430 L1110 400 L1330 545'

/** Kursen for nytårsquizzen. */
const Crash = memo(() => (
  <svg viewBox="0 0 1500 600" className="h-full">
    {[60, 180, 300, 420, 540].map((y) => (
      <path key={y} d={`M60 ${y}H1440`} stroke="#ffffff26" strokeWidth="3" />
    ))}
    <path d="M60 30V570H1440" stroke="#fff" strokeWidth="8" fill="none" />
    <motion.path d={DROP} fill="none" stroke="#ff3b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.7, duration: 1.6, ease: 'easeIn' }} />
    <motion.path d="M1240 552 L1352 560 L1312 455" fill="none" stroke="#ff3b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.25, duration: 0.05 }} />
  </svg>
))

const COSTS = [
  { at: NEON, name: 'Neonlys', percent: 93, color: '#ff2bd6' },
  { at: SONGS, name: 'Introsange', percent: 7, color: '#00f0ff' },
  { at: BUZZERS, name: 'Buzzerlyde', percent: 0, color: '#ffe14d' },
]

/** Budgettet, én post ad gangen. */
function Budget({ t }: { t: number }) {
  return (
    <div className="flex w-[1560px] flex-col gap-8 text-white">
      <div className="text-[50px] leading-none font-extrabold">Sådan er budgettet brugt</div>
      {COSTS.map((c) => (
        <div key={c.name} className="flex h-[124px] items-center gap-8" style={{ visibility: t >= c.at ? 'visible' : 'hidden' }}>
          <span className="w-[340px] text-[56px] font-semibold">{c.name}</span>
          <div className="relative h-full w-[940px] bg-white/10">
            <motion.div
              className="absolute inset-y-0 left-0 origin-left"
              style={{ width: `${c.percent}%`, background: c.color, boxShadow: `0 0 50px ${c.color}` }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: t >= c.at ? 1 : 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          </div>
          <span className="text-[72px] font-extrabold tabular-nums">{c.percent} %</span>
        </div>
      ))}
    </div>
  )
}

const NOISES = [
  { text: 'DYYYT!', x: 150, y: 90, turn: -8 },
  { text: 'BÅÅÅT!', x: 1010, y: 60, turn: 7 },
  { text: 'DING!', x: 1080, y: 380, turn: -5 },
]

/** En mund, der selv leverer buzzerlyden. */
const Mouth = memo(() => (
  <div className="relative h-full w-[1500px]">
    <svg viewBox="-300 -300 600 600" className="absolute left-[450px] h-full">
      <motion.g animate={{ scaleY: [0.55, 1, 0.7, 1.05, 0.55] }} transition={{ duration: 0.9, repeat: Infinity }}>
        <path d="M-270 0 C-190 -190 -60 -190 0 -130 C60 -190 190 -190 270 0 C190 220 -190 220 -270 0Z" fill="#ff2447" />
        <path d="M-205 0 C-140 -110 140 -110 205 0 C140 130 -140 130 -205 0Z" fill="#3a0010" />
        <path d="M-150 -52 C-80 -84 80 -84 150 -52 L138 -22 H-138Z" fill="#fff" />
        <ellipse cx="0" cy="72" rx="95" ry="30" fill="#ff7a90" />
      </motion.g>
    </svg>
    {NOISES.map((n, i) => (
      <motion.div
        key={n.text}
        className="absolute bg-white px-8 py-4 text-[84px] leading-none font-extrabold text-[#0b1a45]"
        style={{ left: n.x, top: n.y, rotate: n.turn }}
        initial={{ scale: 0 }}
        animate={{ scale: [0, 1.15, 1] }}
        transition={{ delay: 0.35 + i * 0.45, duration: 0.25 }}
      >
        {n.text}
      </motion.div>
    ))}
  </div>
))

const Medal = memo(() => (
  <motion.svg viewBox="-300 -300 600 600" className="h-full" initial={{ scale: 0.3, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 12 }}>
    <path d="M-120 60 L-190 290 L-105 245 L-50 295 L0 120 L50 295 L105 245 L190 290 L120 60Z" fill={RED} />
    <circle cy="-60" r="215" fill="#b7791f" />
    <circle cy="-60" r="195" fill="#ffd84d" />
    <circle cy="-60" r="160" fill="none" stroke="#b7791f" strokeWidth="8" />
    <text y="10" textAnchor="middle" fontSize="210" fontWeight="800" fill="#5b3a05">1</text>
    <text y="62" textAnchor="middle" fontSize="50" fontWeight="800" fill="#5b3a05">POINT</text>
  </motion.svg>
))
