import { motion, useAnimate } from 'motion/react'
import { memo, useEffect, useState, type ReactNode } from 'react'
import { NEWS } from '../../core/music'
import type { Team } from '../../core/types'
import { reportsFor } from '../../core/teamJokes'
import { NewsReport, useReport } from './NewsReport'
import { TeamBadge } from './Scenes'
import { Newsreader } from './Newsreader'
import { useSongTime } from './useSongTime'

export const NEWS_SRC = `${import.meta.env.BASE_URL}audio/breaking.mp3`

/** Jinglen slår ind efter støjen. Samme tal som STATIC i scripts/make-news.py. */
const STING = 0.5
/** Efter så mange sekunder dækker nyheden hele skærmen. */
export const NEWS_COVERS = 0.6

const RED = '#d90429'
const [HELLO, SAVINGS, NEON, SONGS, BUZZERS, SOUND, PRIZE] = NEWS.lines.map((l) => l.at)
/** Den røde forside viger for studiet, lige før værten siger noget. */
const STUDIO = HELLO - 0.35

const HEADLINES = [
  { at: STUDIO, text: 'Nytårsquiz ramt af besparelser' },
  { at: NEON, text: 'Hele budgettet er brugt på neonlys' },
  { at: SONGS, text: 'Dårlige introsange sprænger budgettet' },
  { at: BUZZERS, text: 'Ikke råd til lydeffekter på buzzerne' },
  { at: SOUND, text: 'Deltagerne må selv sige lyden' },
  { at: PRIZE, text: 'Bedste lyd får et spin på lykkehjulet' },
]
const TICKER = ['Neonlysene var på tilbud', 'Det var introsangene ikke', 'Værten afviser at vise regnskabet', 'Champagnen er ikke berørt af besparelserne', 'Eksperter kalder budgettet ”meget lyserødt”', 'Buzzere kan afhentes, når de er betalt']

/** Falsk nyhedsudsendelse, der bryder ind i rundens intro. Når oplæseren er færdig, kommer der et indslag om hvert hold, til hosten går videre. */
export function BreakingNews({ startedAt, teams }: { startedAt: number; teams: Team[] }) {
  const { t, now, blocked } = useSongTime(NEWS_SRC, startedAt, NEWS.seconds, true)
  // Genindlæses skærmen senere, vises slutbilledet uden den røde forside.
  const [late] = useState(() => Date.now() - startedAt > STUDIO * 1000)
  const [scope, animate] = useAnimate()
  const sting = t >= STING
  useEffect(() => {
    if (sting && !late && scope.current) void animate(scope.current, { x: [0, -24, 18, -8, 0], y: [0, 12, -10, 4, 0] }, { duration: 0.4 })
  }, [sting, late, animate, scope])

  const reports = reportsFor(teams)
  const report = useReport(startedAt + NEWS.seconds * 1000, reports.length)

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
              {report === null ? <Picture t={t} now={now} teams={teams} /> : <NewsReport key={report} report={reports[report % reports.length]} />}
              <LowerThird tag={report === null ? undefined : reports[report % reports.length].source} headline={report === null ? headline.text : reports[report % reports.length].text} />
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
function LowerThird({ tag = 'BREAKING NEWS', headline }: { tag?: string; headline: string }) {
  return (
    <motion.div className="absolute inset-x-0 bottom-0" initial={{ y: 400 }} animate={{ y: 0 }} transition={{ delay: 0.35, duration: 0.45, ease: 'easeOut' }}>
      <div className="inline-block px-[70px] py-4 text-[44px] leading-none font-extrabold text-white" style={{ background: RED }}>
        {tag}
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

/** Værten byder velkommen i studiet, så overtager grafikken, og til sidst er vi tilbage hos værten. */
function Picture({ t, now, teams }: { t: number; now: () => number; teams: Team[] }) {
  if (t >= PRIZE) return <Newsreader key="slut" now={now}><Medal /></Newsreader>
  if (t >= SOUND) return <Shown key="lyd"><Mouth teams={teams} /></Shown>
  if (t >= NEON) return <Shown key="budget"><Budget t={t} /></Shown>
  return <Newsreader key="start" now={now}><Crash /></Newsreader>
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
    <motion.path d={DROP} fill="none" stroke="#ff3b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0.01, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: SAVINGS - STUDIO + 0.6, duration: 1.6, ease: 'easeIn', opacity: { delay: SAVINGS - STUDIO + 0.6, duration: 0.05 } }} />
    <motion.path d="M1240 552 L1352 560 L1312 455" fill="none" stroke="#ff3b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: SAVINGS - STUDIO + 2.15, duration: 0.05 }} />
  </svg>
))

const TRACK = 940
/** Introsangenes søjle fortsætter ud over skærmens kant. */
const OVERFLOW = 1420
const SONG_PERCENT = 847
const SHARDS = Array.from({ length: 22 }, (_, i) => ({ x: 60 + ((i * 173) % 420), y: ((i * 211) % 900) - 560, turn: ((i * 97) % 700) - 350, size: 22 + ((i * 29) % 44) }))
const ramp = (t: number, from: number, seconds: number) => Math.min(1, Math.max(0, (t - from) / seconds))

/** Budgettet, én post ad gangen. Introsangene rammer 100 %, ryster og brager så gennem skalaen. */
function Budget({ t }: { t: number }) {
  const crash = NEWS.burst
  const fill = Math.min(1, (crash - SONGS) * 0.55)
  const burst = t >= crash
  const straining = !burst && t >= SONGS + fill
  const songs = Math.round(burst ? 100 + (SONG_PERCENT - 100) * ramp(t, crash, 0.8) : 100 * ramp(t, SONGS, fill))
  return (
    <motion.div className="relative flex w-[1560px] flex-col gap-8 text-white" animate={burst ? { x: [0, -46, 38, -26, 16, -6, 0], y: [0, 24, -20, 12, -6, 0, 0] } : { x: 0, y: 0 }} transition={{ duration: 0.7 }}>
      <div className="flex text-[50px] leading-none font-extrabold">Sådan er budgettet brugt</div>
      <Cost name="Neonlys" shown={t >= NEON} percent={93}>
        <Bar width={TRACK * 0.93} color="#ff2bd6" />
      </Cost>
      <Cost name="Introsange" shown={t >= SONGS} percent={songs} over={burst}>
        <motion.div className="absolute inset-0" animate={straining ? { x: [0, 7, -5, 6, 0] } : { x: 0 }} transition={straining ? { duration: 0.12, repeat: Infinity } : { duration: 0.05 }}>
          <motion.div
            className="absolute inset-y-0 left-0 origin-left"
            style={{ width: OVERFLOW, background: '#00f0ff', boxShadow: '0 0 50px #00f0ff' }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: burst ? 1 : t >= SONGS ? TRACK / OVERFLOW : 0 }}
            transition={burst ? { duration: 0.16, ease: 'easeOut' } : { duration: fill, ease: 'easeIn' }}
          />
        </motion.div>
      </Cost>
      <Cost name="Buzzerlyde" shown={t >= BUZZERS} percent={0} />

      {/* Skalaens ende. Den knækker og falder ned, når introsangene kører igennem. */}
      <motion.div
        className="absolute top-0 w-[10px] origin-bottom bg-white"
        style={{ left: 372 + TRACK - 5, height: 530 }}
        initial={false}
        animate={burst ? { rotate: 75, x: 260, y: 900 } : { rotate: straining ? [0, 1.2, -0.6, 0] : 0, x: 0, y: 0 }}
        transition={burst ? { duration: 0.8, ease: 'easeIn' } : straining ? { duration: 0.14, repeat: Infinity } : { duration: 0.05 }}
      >
        <span className="absolute top-0 right-[26px] text-[44px] leading-none font-extrabold whitespace-nowrap">100 %</span>
      </motion.div>

      {burst &&
        SHARDS.map((s, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: 372 + TRACK, top: 290, width: s.size, height: s.size, background: ['#fff', '#00f0ff', '#ffe14d'][i % 3], clipPath: 'polygon(0 15%, 100% 0, 60% 100%)' }}
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{ x: s.x, y: [0, s.y, s.y + 700], rotate: s.turn, opacity: [1, 1, 0] }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        ))}
      {burst && (
        <motion.div
          className="absolute top-[222px] left-[420px] border-[10px] border-white px-8 py-4 text-[92px] leading-none font-extrabold"
          style={{ background: RED, rotate: -5 }}
          initial={{ scale: 3.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.16, ease: 'easeIn' }}
        >
          OVER BUDGET!
        </motion.div>
      )}
    </motion.div>
  )
}

/** En post i budgettet: navn, bane og procent. */
function Cost({ name, shown, percent, over, children }: { name: string; shown: boolean; percent: number; over?: boolean; children?: ReactNode }) {
  return (
    <div className="flex h-[124px] items-center gap-8" style={{ visibility: shown ? 'visible' : 'hidden' }}>
      <span className="w-[340px] text-[56px] font-semibold">{name}</span>
      <div className="relative h-full shrink-0 bg-white/10" style={{ width: TRACK }}>
        {shown && children}
      </div>
      <span className={`relative text-[72px] font-extrabold whitespace-nowrap tabular-nums ${over ? 'text-[#0b1a45]' : ''}`}>{percent} %</span>
    </div>
  )
}

const Bar = ({ width, color }: { width: number; color: string }) => (
  <motion.div className="absolute inset-y-0 left-0 origin-left" style={{ width, background: color, boxShadow: `0 0 50px ${color}` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
)

const NOISES = [
  { text: 'DYYYT!', x: 150, y: 90, turn: -8 },
  { text: 'BÅÅÅT!', x: 1010, y: 60, turn: 7 },
  { text: 'DING!', x: 1080, y: 380, turn: -5 },
]

/** En mund, der selv leverer buzzerlyden, med holdene på hver sin side. */
const Mouth = memo(({ teams }: { teams: Team[] }) => (
  <div className="relative h-full w-[1500px]">
    <svg viewBox="-300 -300 600 600" className="absolute left-[450px] h-full">
      <motion.g animate={{ scaleY: [0.55, 1, 0.7, 1.05, 0.55] }} transition={{ duration: 0.9, repeat: Infinity }}>
        <path d="M-270 0 C-190 -190 -60 -190 0 -130 C60 -190 190 -190 270 0 C190 220 -190 220 -270 0Z" fill="#ff2447" />
        <path d="M-205 0 C-140 -110 140 -110 205 0 C140 130 -140 130 -205 0Z" fill="#3a0010" />
        <path d="M-150 -52 C-80 -84 80 -84 150 -52 L138 -22 H-138Z" fill="#fff" />
        <ellipse cx="0" cy="72" rx="95" ry="30" fill="#ff7a90" />
      </motion.g>
    </svg>
    {[teams.slice(0, Math.ceil(teams.length / 2)), teams.slice(Math.ceil(teams.length / 2))].map((side, right) => (
      <div key={right} className={`absolute inset-y-0 flex w-[430px] flex-wrap content-center items-center justify-center gap-5 ${right ? '-right-[60px]' : '-left-[60px]'}`}>
        {side.map((team, i) => (
          <motion.div key={team.id} initial={{ scale: 0, rotate: right ? 12 : -12 }} animate={{ scale: 1, rotate: right ? 4 : -4 }} transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 260, damping: 15 }}>
            <TeamBadge team={team} size={side.length === 1 ? 400 : side.length === 2 ? 270 : 190} />
          </motion.div>
        ))}
      </div>
    ))}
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
    <motion.g style={{ x: 0, y: -60 }} animate={{ rotate: 360 }} transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}>
      <circle r="165" fill="#0b0614" />
      {['#ff2bd6', '#ffe14d', '#00f0ff', '#39ff88', '#a855f7', '#ff8a3d'].map((color, i) => (
        <path key={color} d="M0 0 L-80 -138.6 A160 160 0 0 1 80 -138.6 Z" fill={color} stroke="#0b0614" strokeWidth="6" transform={`rotate(${i * 60})`} />
      ))}
    </motion.g>
    <circle cy="-60" r="34" fill="#fff" stroke="#0b0614" strokeWidth="6" />
    <path d="M-30 -268 H30 L0 -196Z" fill="#fff" stroke="#0b0614" strokeWidth="6" strokeLinejoin="round" />
  </motion.svg>
))
