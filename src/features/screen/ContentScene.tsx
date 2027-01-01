import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { BOARD_SIZE, boardCols, gain, isSoundOnly, nextTeam, type LiveBoard, type LiveContent, type LiveGuess, type LiveQuestion, type LiveRoundIntro } from '../../core/content'
import { loadSealed, unseal } from '../../core/sealedVideo'
import { isJingleIntro } from '../../core/music'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { startFinaleLoop } from './finaleLoop'
import { FinaleQuestion } from './FinaleQuestion'
import { PhoneQr } from './PhoneQr'
import { PenaltyBanner, Stakes } from './Stakes'
import { MediaView, SnippetLadder } from './MediaView'
import { JingleIntroView } from './JingleIntroView'
import { MapScene } from './MapScene'
import { MixtapeIntro } from './MixtapeIntro'
import { PrizeWheelIntro, WheelIntro } from './WheelIntro'
import { BeltQuestion } from './BeltQuestion'
import { BreakScene } from './BreakScene'
import { STARTS } from './starts'
import { AboveScoreBar } from './ScoreBar'
import { TeamBadge } from './Scenes'
import { TimerView } from './TimerView'

export function ContentScene({ content, teams }: { content: LiveContent | null; teams: Team[] }) {
  const turnId = content?.kind === 'board' ? content.turn : content?.kind === 'question' ? onTurn(content, teams) : null
  const turn = teams.find((t) => t.id === turnId) ?? null
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid opacity-30" />
      </div>
      <AnimatePresence mode="wait">
        {content?.kind === 'round-intro' &&
          (content.video === 'mixtape' ? (
            <MixtapeIntro key={`mixtape-${content.startedAt}`} startedAt={content.startedAt ?? 0} number={content.number} subtitle={content.subtitle} />
          ) : isJingleIntro(content.video) ? (
            <JingleIntroView key={`jingle-${content.startedAt}`} name={content.video} startedAt={content.startedAt ?? 0} title={content.title} news={content.news} teams={teams} />
          ) : content.video ? (
            <IntroVideo key={`video-${content.startedAt}`} video={content.video} sealKey={content.videoKey} startedAt={content.startedAt ?? 0} />
          ) : (
            <RoundIntro key={`intro-${content.roundId}`} c={content} />
          ))}
        {content?.kind === 'map' &&
          (content.startedAt !== undefined && content.surprise?.place === content.at ? (
            <WheelIntro key={`map-${content.startedAt}`} map={content} startedAt={content.startedAt} teams={teams} />
          ) : (
            <AboveScoreBar key="map"><MapScene map={content} teams={teams} /></AboveScoreBar>
          ))}
        {content?.kind === 'wheel-intro' && <PrizeWheelIntro key={`hjul-${content.startedAt}`} startedAt={content.startedAt} team={teams.find((t) => t.id === content.teamId) ?? null} />}
        {content?.kind === 'break' && <BreakScene key={`pause-${content.nextId}`} b={content} teams={teams} />}
        {content?.kind === 'guess' && <AboveScoreBar key={`guess-${content.roundId}`}><GuessView g={content} /></AboveScoreBar>}
        {content?.kind === 'board' && <AboveScoreBar key={`board-${content.roundId}`}><BoardView b={content} turn={turn} /></AboveScoreBar>}
        {content?.kind === 'timer' && <AboveScoreBar key={`timer-${content.roundId}`}><TimerView t={content} team={teams.find((t) => t.id === content.teamId) ?? null} teams={teams} /></AboveScoreBar>}
        {content?.kind === 'question' && <AboveScoreBar key={`q-${content.questionId}`}>{content.task ? <TaskView q={content} teams={teams} /> : content.beltFrom !== undefined ? <BeltQuestion q={content} teams={teams} /> : isCategoryScreen(content) ? <CategoryQuestion q={content} turn={turn} /> : content.readAloud && content.category === undefined && (!content.media || isSoundOnly(content.media)) ? <FinaleQuestion q={content} /> : <QuestionView q={content} turn={turn} />}</AboveScoreBar>}
      </AnimatePresence>
      {content?.kind === 'round-intro' && content.penalty && <PenaltyBanner key={content.startedAt} intro={content} cost={content.penalty} />}
    </div>
  )
}

/** Holdet på banneret: det, der må svare, og når svaret er vist, det, der vælger det næste felt. */
function onTurn(q: LiveQuestion, teams: Team[]): string | null {
  if (q.category === undefined || q.answer === null) return q.turn ?? null
  const ids = [...teams].sort((a, b) => a.sort - b.sort).map((t) => t.id)
  return (q.used?.length ?? 0) < Math.min(BOARD_SIZE, q.total) ? nextTeam(ids, q.opener ?? null) : null
}

/** Lynrunden før en hemmelig runde: et hint og ét point på spil. */
function GuessView({ g }: { g: LiveGuess }) {
  const qr = g.phoneAnswer // med QR-koden bliver alt andet mindre, så det hele kan være der
  return (
    <motion.div
      className={`absolute inset-0 flex flex-col items-center justify-center px-[120px] text-center ${qr ? 'gap-7' : 'gap-12'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="font-retro text-[64px] font-black tracking-[0.4em] neon-cyan"
        initial={{ y: -120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.1 }}
      >
        ⚡ LYNRUNDE ⚡
      </motion.div>
      <motion.h1
        className={`font-retro leading-[1.1] font-black neon-pink ${qr ? 'text-[70px]' : 'text-[104px]'}`}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 13, delay: 0.35 }}
      >
        Hvad handler næste runde om?
      </motion.h1>
      <motion.div
        className={`max-w-[1500px] rounded-[40px] border-4 border-neon-yellow bg-black/80 px-20 ${qr ? 'py-6' : 'py-12'}`}
        initial={{ rotateX: 90, opacity: 0 }}
        animate={{ rotateX: 0, opacity: 1, boxShadow: ['0 0 40px #ffe14d55', '0 0 110px #ffe14dbb', '0 0 40px #ffe14d55'] }}
        transition={{ delay: 1.2, duration: 0.5, boxShadow: { delay: 1.2, duration: 2.4, repeat: Infinity } }}
      >
        <div className="mb-3 font-retro text-[32px] font-bold tracking-[0.4em] text-neon-yellow">HINT</div>
        <div className="font-sans leading-tight font-extrabold text-white" style={{ fontSize: (g.hint.length > 70 ? 64 : 84) * (qr ? 0.75 : 1) }}>
          {g.hint}
        </div>
      </motion.div>
      <motion.div
        className="rounded-full border-2 border-neon-cyan px-10 py-3 font-retro text-[40px] font-bold text-neon-cyan"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
      >
        1 POINT FOR RIGTIGT GÆT
      </motion.div>
      {qr && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
          <PhoneQr kind={qr} />
        </motion.div>
      )}
    </motion.div>
  )
}

/** Er den krypterede video ikke i gang efter så længe, spilles den tegnede i stedet. */
const VIDEO_START_MS = 8000

/** Henter og åbner en krypteret video. Giver en adresse, som et <video> kan spille. */
function useSealed(video: string, part: 'video' | 'loop', key: string | undefined, onError?: () => void) {
  const [src, setSrc] = useState<string>()
  const failed = useEffectEvent(() => onError?.())
  useEffect(() => {
    if (!key) return
    let gone = false
    let url: string | undefined
    loadSealed(video, part)
      .then((file) => unseal(file, key))
      .then((mp4) => {
        if (gone) return
        url = URL.createObjectURL(new Blob([mp4], { type: 'video/mp4' }))
        setSrc(url)
      })
      .catch(() => !gone && failed())
    return () => {
      gone = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [video, part, key])
  return src
}

/**
 * Rundens egen musikvideo. Den starter selv, og bagefter kører slutbilledet i ring, mens sangen fortsætter uden vokal, til hosten går videre.
 * Med en nøgle spilles den krypterede video; fejler den, spilles siden i public/.
 */
function IntroVideo({ video, sealKey, startedAt }: { video: string; sealKey?: string; startedAt: number }) {
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [looping, setLooping] = useState(false)
  const loop = useRef<HTMLVideoElement>(null)
  const main = useRef<HTMLVideoElement>(null)
  const drawn = useRef<HTMLIFrameElement>(null)
  // Sangen fortsætter uden vokal under slutbilledet. Den følger hostens musikknap og skyder.
  const volume = useShow((s) => (s.snapshot.live.musicOff ? 0 : s.snapshot.live.musicVolume / 50))
  const song = useRef<ReturnType<typeof startFinaleLoop>>(null)
  const firstVolume = useEffectEvent(() => volume)
  useEffect(() => {
    if (video !== 'finale') return
    song.current = startFinaleLoop(() => main.current ?? drawn.current?.contentDocument?.querySelector('audio'), startedAt, firstVolume())
    return () => song.current?.stop()
  }, [video, startedAt])
  useEffect(() => song.current?.setVolume(volume), [volume])
  const sealed = !!sealKey && !failed
  const src = useSealed(video, 'video', sealKey, () => setFailed(true))
  // Kan slutbilledet ikke hentes, bliver videoens sidste billede bare stående.
  const loopSrc = useSealed(video, 'loop', sealKey)
  useEffect(() => {
    if (ended && loopSrc) void loop.current?.play().catch(() => {})
  }, [ended, loopSrc])
  useEffect(() => {
    if (!sealed || playing) return
    const t = setTimeout(() => setFailed(true), VIDEO_START_MS)
    return () => clearTimeout(t)
  }, [sealed, playing])

  return (
    <motion.div className="absolute inset-0 bg-black" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      {sealed ? (
        <video
          ref={main}
          className="h-full w-full object-contain"
          src={src}
          autoPlay
          playsInline
          onLoadedMetadata={(e) => {
            // Efter en genindlæsning hopper den ind, hvor den var nået til.
            const at = (Date.now() - startedAt) / 1000
            if (at > 3) e.currentTarget.currentTime = Math.min(at, e.currentTarget.duration - 0.05)
          }}
          onPlaying={() => setPlaying(true)}
          onEnded={() => setEnded(true)}
          onError={() => setFailed(true)}
        />
      ) : (
        <iframe
          ref={drawn}
          className="h-full w-full border-0"
          src={`${import.meta.env.BASE_URL}${video}/index.html?start=${startedAt}`}
          allow="autoplay"
          title="Rundeintro"
        />
      )}
      {sealed && loopSrc && (
        // Ligger klar oven på videoen og tones ind, når den er slut.
        <video
          ref={loop}
          className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
          style={{ opacity: looping ? 1 : 0 }}
          src={loopSrc}
          preload="auto"
          loop
          muted
          playsInline
          onPlaying={() => setLooping(true)}
        />
      )}
    </motion.div>
  )
}

function RoundIntro({ c }: { c: LiveRoundIntro }) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-[120px] text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="font-retro text-[72px] font-black tracking-[0.5em] neon-cyan"
        initial={{ y: -120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.1 }}
      >
        RUNDE {c.number}
      </motion.div>
      <motion.h1
        className="font-display leading-[1.05] neon-pink"
        style={{ fontSize: Math.min(170, Math.floor(1700 / (Math.max(6, c.title.length) * 0.85))) }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: [0, 1, 0.4, 1, 0.8, 1] }}
        transition={{ scale: { type: 'spring', stiffness: 90, damping: 12, delay: 0.35 }, opacity: { duration: 1.2, delay: 0.35 } }}
      >
        {c.title}
      </motion.h1>
      {c.subtitle && (
        <motion.p
          className="max-w-[1400px] font-retro text-[44px] text-white/85"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.6 }}
        >
          {c.subtitle}
        </motion.p>
      )}
    </motion.div>
  )
}

/** Stort banner i holdets farve. Nyt hold svinger ind, så skiftet er til at få øje på. */
function TurnBanner({ team, label, size }: { team: Team; label: string; size: number }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={team.id}
        className="flex max-w-full items-center gap-6 rounded-full border-4 bg-black/80 font-retro font-black whitespace-nowrap"
        style={{ borderColor: team.color, boxShadow: `0 0 60px ${team.color}aa`, padding: `${size * 0.2}px ${size * 0.7}px`, fontSize: size }}
        initial={{ opacity: 0, x: -160, scale: 0.7 }}
        animate={{ opacity: 1, x: 0, scale: [0.7, 1.12, 1] }}
        exit={{ opacity: 0, x: 160 }}
        transition={{ duration: 0.45 }}
      >
        <TeamBadge team={team} size={size * 1.25} />
        <span className="shrink-0 text-white/80" style={{ fontSize: size * 0.6 }}>
          {label}
        </span>
        <span className="truncate" style={{ color: team.color }}>
          {team.name}
        </span>
      </motion.div>
    </AnimatePresence>
  )
}

const TILE_COLORS = ['#ff2bd6', '#00f0ff', '#a855f7', '#ffe14d']

/** Kategoripladen: op til 8 felter (4 × 2). Brugte felter slukkes. */
function BoardView({ b, turn }: { b: LiveBoard; turn: Team | null }) {
  const cols = boardCols(b.tiles.length)
  return (
    <motion.div
      className="absolute inset-0 flex flex-col gap-10 px-[80px] pt-[50px] pb-[70px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex min-h-[110px] items-center justify-between gap-12">
        <div className={turn ? 'shrink-0' : 'w-full text-center'}>
          <h1 className={`font-retro leading-none font-black neon-cyan ${turn ? 'text-[60px]' : 'text-[76px]'}`}>{b.roundTitle}</h1>
          {turn && b.why && b.used.length === 0 && <p className="mt-4 font-sans text-[34px] leading-none font-bold text-neon-yellow">{STARTS[b.why]}</p>}
        </div>
        {turn && (
          <div className="flex min-w-0 justify-end">
            <TurnBanner team={turn} label="VÆLGER:" size={58} />
          </div>
        )}
      </div>
      <div className="grid flex-1 auto-rows-fr gap-8" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {b.tiles.map((t, i) => {
          const used = b.used.includes(t.id)
          const color = TILE_COLORS[(i + Math.floor(i / cols)) % TILE_COLORS.length]
          const label = t.category || `Felt ${i + 1}`
          // Orbitron er ca. 0,85 em bred pr. tegn, så det længste ord bestemmer størrelsen.
          const longest = Math.max(...label.split(/\s+/).map((w) => w.length), 5)
          const size = Math.min(cols === 4 ? 56 : cols === 3 ? 68 : 84, Math.floor((cols === 4 ? 360 : cols === 3 ? 500 : 760) / (longest * 0.85)))
          return (
            <motion.div
              key={t.id}
              className="flex items-center justify-center rounded-3xl border-4 px-5 text-center font-retro leading-tight font-black text-white uppercase"
              style={{
                fontSize: size,
                borderColor: used ? '#ffffff22' : color,
                background: used ? '#00000066' : `linear-gradient(160deg, ${color}55, #0b0614ee 70%)`,
                boxShadow: used ? 'none' : `0 0 45px ${color}77`,
              }}
              initial={{ opacity: 0, rotateY: 90 }}
              animate={{ opacity: 1, rotateY: 0 }}
              transition={{ type: 'spring', stiffness: 130, damping: 15, delay: 0.15 + i * 0.09 }}
            >
              <span className={used ? 'line-through opacity-25' : ''}>{label}</span>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

/** Opgave uden svar: alle hold ses, og det hold, der er på, lyser op. */
function TaskView({ q, teams }: { q: LiveQuestion; teams: Team[] }) {
  const order = [...teams].sort((a, b) => a.sort - b.sort)
  const size = Math.min(300, Math.floor(1100 / Math.max(order.length, 1)))
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-between px-[90px] pt-[50px] pb-[50px] text-center"
      initial={{ opacity: 0, x: 120 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -120 }}
      transition={{ type: 'spring', stiffness: 110, damping: 20 }}
    >
      <div className="font-retro text-[34px] font-bold neon-cyan">{q.roundTitle}</div>
      <h1 className="max-w-[1650px] font-retro leading-tight font-black neon-pink" style={{ fontSize: q.prompt.length > 45 ? 64 : 84 }}>
        {q.prompt}
      </h1>
      <div className="flex w-full items-center justify-center gap-[70px]">
        {order.map((t) => {
          const on = t.id === q.turn
          return (
            <motion.div
              key={t.id}
              className="flex min-w-0 flex-col items-center gap-5 rounded-[40px] border-4 bg-black/70 p-8"
              style={{ borderColor: t.color, boxShadow: on ? `0 0 110px ${t.color}` : `0 0 25px ${t.color}55`, maxWidth: Math.floor(1500 / order.length) }}
              initial={false}
              animate={{ scale: on ? 1.08 : q.turn ? 0.88 : 1, opacity: on || !q.turn ? 1 : 0.4 }}
              transition={{ type: 'spring', stiffness: 170, damping: 14 }}
            >
              <TeamBadge team={t} size={size} />
              <span className="max-w-full truncate font-retro text-[52px] leading-tight font-black" style={{ color: t.color }}>
                {t.name}
              </span>
            </motion.div>
          )
        })}
      </div>
      <div className="rounded-full border-4 border-neon-yellow bg-black/80 px-14 py-3 font-retro text-[44px] font-black text-neon-yellow">
        BEDSTE HOLD VINDER ET SPIN PÅ LYKKEHJULET
      </div>
    </motion.div>
  )
}

/** Kan feltet vises med kategoriens navn alene? Lyd, video, ledetråde, zoom og QR-kode har brug for det almindelige spørgsmål. */
const isCategoryScreen = (q: LiveQuestion) => q.category !== undefined && (!q.media || (q.media.kind === 'image' && !q.zoom)) && (q.answer !== null || (q.clues.length === 0 && !q.phoneAnswer))

const turnLabel = (q: LiveQuestion) => (q.answer !== null ? 'VÆLGER NÆSTE:' : q.missed?.length ? 'NU MÅ:' : 'SVARER FØRST:')

/**
 * Et felt fra kategoripladen. Hosten læser selv op, så spørgsmålet står aldrig på skærmen: først kun kategoriens navn, bagefter svaret.
 * Har feltet et billede, kommer det frem sammen med svaret.
 */
function CategoryQuestion({ q, turn }: { q: LiveQuestion; turn: Team | null }) {
  const name = q.category || q.roundTitle
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 5)
  const picture = q.answer !== null && q.media !== null
  const answer = q.answer || '—'
  return (
    <motion.div className="absolute inset-0 font-retro font-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.35 }} data-category-question>
      {q.answer === null ? (
        <div className="absolute inset-0 flex flex-col items-center justify-between px-[90px] pt-[60px] pb-[70px] text-center">
          <div className="flex h-[90px] items-center text-[46px] text-neon-yellow">{q.penalty ? <Stakes q={q} /> : <span className="rounded-full border-4 border-neon-yellow bg-black/70 px-10 py-2">{gain(q)} POINT</span>}</div>
          <motion.h1
            className="max-w-[1740px] leading-[1.12] text-balance uppercase neon-pink"
            style={{ fontSize: Math.min(210, Math.floor(1700 / (longest * 0.9))) }}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 150, damping: 14 }}
          >
            {name}
          </motion.h1>
          <div className="flex h-[150px] max-w-full items-center">{turn && <TurnBanner team={turn} label={turnLabel(q)} size={76} />}</div>
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col px-[80px] pt-[40px] pb-[50px]">
          <div className="flex h-[90px] items-center justify-between gap-10">
            <span className="shrink-0 text-[42px] uppercase neon-pink">{name}</span>
            {turn && (
              <div className="min-w-0">
                <TurnBanner team={turn} label={turnLabel(q)} size={44} />
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-7">
            {picture && (
              <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 17 }}>
                <MediaView key={q.media!.url} q={q} width={1500} height={answer.length > 40 ? 560 : 620} />
              </motion.div>
            )}
            <motion.div
              className={`max-w-[1740px] rounded-[36px] border-[6px] border-neon-yellow bg-black/90 text-center shadow-[0_0_80px_#ffe14d88] ${picture ? 'px-14 py-3' : 'px-20 py-12'}`}
              initial={{ opacity: 0, y: 60, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            >
              <div className={`tracking-[0.4em] text-neon-yellow ${picture ? 'text-[24px]' : 'text-[40px]'}`}>SVAR</div>
              <div className="leading-tight text-balance text-white" style={{ fontSize: picture ? (answer.length > 40 ? 46 : 70) : answer.length > 40 ? 88 : answer.length > 20 ? 110 : 150 }}>
                {answer}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

function QuestionView({ q, turn }: { q: LiveQuestion; turn: Team | null }) {
  const hasMedia = !!q.media
  // Et billede uden ledetråde fylder så meget, som der er plads til.
  const bigImage = q.media?.kind === 'image' && q.answer === null && q.clues.length === 0
  const ladder = q.answer === null && q.snippet !== undefined ? q.media?.snippets : undefined
  const promptSize = hasMedia ? (q.prompt.length > 80 ? 44 : 56) : q.prompt.length > 120 ? 64 : q.prompt.length > 60 ? 80 : 100

  return (
    <motion.div
      className="absolute inset-0 flex flex-col px-[90px] pt-[50px] pb-[60px]"
      initial={{ opacity: 0, x: 120 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -120 }}
      transition={{ type: 'spring', stiffness: 110, damping: 20 }}
    >
      <div className="flex items-center justify-between gap-10 font-retro text-[34px] font-bold">
        <span className="shrink-0 neon-cyan">{q.category || q.roundTitle}</span>
        {turn && (
          <div className="min-w-0">
            <TurnBanner team={turn} label={turnLabel(q)} size={46} />
          </div>
        )}
        <span className="flex shrink-0 items-center gap-6">
          {q.category === undefined && (
            <span className="text-white/70">
              {q.number} / {q.total}
            </span>
          )}
          {q.penalty ? (
            <Stakes q={q} />
          ) : (
            <span className="rounded-full border-2 border-neon-yellow px-6 py-1 text-neon-yellow">
              {gain(q)} POINT
            </span>
          )}
        </span>
      </div>

      <div className={`flex flex-1 flex-col items-center gap-8 ${hasMedia ? 'justify-start pt-6' : 'justify-center'}`}>
        {q.prompt && q.category === undefined && (
          <h2 className="max-w-[1650px] text-center font-sans leading-tight font-extrabold text-white" style={{ fontSize: promptSize }}>
            {q.prompt}
          </h2>
        )}
        {hasMedia && <MediaView key={q.media!.url} q={q} width={bigImage ? 1600 : q.answer !== null ? 1000 : q.clues.length ? 1100 : 1300} height={bigImage ? 720 : q.answer !== null ? 500 : q.clues.length ? (ladder ? 400 : 560) : ladder ? 480 : 620} />}
        {q.phoneAnswer && q.answer === null && <PhoneQr kind={q.phoneAnswer} />}
        {ladder && <SnippetLadder snippets={ladder} active={q.snippet!} />}
        {q.clues.length > 0 && q.answer === null && (
          <div className="flex flex-wrap justify-center gap-5">
            <AnimatePresence>
              {q.clues.map((c, i) => (
                <motion.div
                  key={i}
                  className="rounded-2xl border-2 border-neon-purple bg-black/70 px-8 py-4 font-retro text-[40px] font-bold text-white shadow-[0_0_30px_#a855f777]"
                  initial={{ opacity: 0, scale: 0.4, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                >
                  <span className="mr-3 text-neon-purple">{i + 1}.</span>
                  {c}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        <AnimatePresence>
          {q.answer !== null && (
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="max-w-[1700px] rounded-3xl border-4 border-neon-yellow bg-black/90 px-16 py-5 text-center shadow-[0_0_80px_#ffe14d88]"
            >
              <div className="font-retro text-[28px] font-bold tracking-[0.4em] text-neon-yellow">SVAR</div>
              <div className="font-retro text-[72px] leading-tight font-black text-white">{q.answer || '—'}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
