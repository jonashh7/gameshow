import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { needsBoth, snippetLabel, snippetWorth, youtubeId, type LiveQuestion, type Media, type Snippet } from '../../core/content'
import { canUseSongFile } from '../../core/songMatch'
import { useSongUrl } from '../../core/songFiles'
import { Cassette } from './Cassette'
import { listenTo } from './sound'
import { createBars } from './spectrum'
import { LOOP_GAP_MS, primeSong, startSnippetLoop, startSong, type YouTubeInfo } from './youtubeLoop'

type Props = { q: LiveQuestion; width: number; height: number }

const MIN_PLAYER_H = 240

/** Viser spørgsmålets medie. Afspilning styres helt fra kontrolpanelet. */
export function MediaView({ q, width, height }: Props) {
  // Ligger sangen som fil på computeren, spilles den i stedet for YouTube.
  const file = useSongUrl(canUseSongFile(q.media) ? q.questionId : null)
  const [badFile, setBadFile] = useState<string | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const m: Media | null = q.media && file && file !== badFile ? { ...q.media, kind: 'audio', url: file } : q.media
  // Billedets eget format, så rammen slutter tæt om det uden sorte kanter.
  const [ratio, setRatio] = useState<number | null>(null)
  if (!m) return null
  // Kassetten hører kun til musikrunden.
  const tape = /mixtape/i.test(q.roundTitle)
  const hidePicture = !!m.audioOnly && q.answer === null
  const box = { width, height }
  // Med svaret spilles hele sangen.
  const loop = q.snippet === undefined ? undefined : q.answer !== null ? null : m.snippets?.[q.snippet]?.seconds
  const player = file === undefined ? null : (
    <MediaPlayer media={m} playing={q.mediaPlaying} nonce={q.mediaNonce} loop={loop} onAnalyser={setAnalyser} onWaiting={setWaiting} onError={() => (file ? setBadFile(file) : setRefused(m.url))} />
  )

  const shrink = Math.min(1, height / MIN_PLAYER_H)

  if (m.kind === 'image') {
    return (
      <div className="relative overflow-hidden rounded-3xl border-4 border-neon-cyan/70 bg-black shadow-[0_0_60px_#00f0ff55]" style={ratio ? { height, width: Math.min(width, height * ratio) } : box}>
        <img
          src={m.url}
          alt=""
          onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || null)}
          className="h-full w-full object-contain transition-transform duration-[1200ms] ease-out"
          style={q.zoom ? { transform: `scale(${q.zoom.scale})`, transformOrigin: `${q.zoom.x}% ${q.zoom.y}%` } : undefined}
        />
        {m.credit && <div className="absolute right-0 bottom-0 rounded-tl-xl bg-black/70 px-3 py-1 font-sans text-[18px] leading-tight font-normal text-white/90">{m.credit}</div>}
      </div>
    )
  }

  if (m.kind === 'audio') {
    return (
      <div className="relative" style={box}>
        {player}
        <Equalizer playing={q.mediaPlaying} tape={tape} strip={height < 200} analyser={analyser} />
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-4 border-neon-pink/70 bg-black shadow-[0_0_60px_#ff2bd655]" style={box}>
      {/* YouTube kræver en afspiller på mindst 200 px, hvor over halvdelen kan ses. I en lav stribe skaleres den derfor ned i stedet for at blive klippet over. */}
      <div className="origin-top-left" style={{ width: width / shrink, height: height / shrink, transform: shrink < 1 ? `scale(${shrink})` : undefined }}>
        {player}
      </div>
      {hidePicture && (
        <div className="absolute inset-0 bg-[#0b0614]">
          <Equalizer playing={q.mediaPlaying && !waiting && refused !== m.url} tape={tape} strip={height < 200} />
          {(refused === m.url || waiting) && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0b0614] text-[34px] font-bold text-white">{refused === m.url ? 'YouTube vil ikke afspille sangen her' : 'Henter sangen…'}</div>
          )}
        </div>
      )}
    </div>
  )
}

type PlayerProps = {
  media: Media
  playing: boolean
  /** Ændres for at starte forfra. */
  nonce: number
  /** Musikquiz: spil så mange sekunder i loop. null = hele sangen i loop. undefined = spil én gang. */
  loop?: number | null
  /** Lydfiler: her kan neonbjælkerne lytte med. null = kan ikke lade sig gøre. */
  onAnalyser?: (a: AnalyserNode | null) => void
  /** Filen kan ikke spilles, eller YouTube siger nej, f.eks. fordi ejeren ikke tillader sangen på andre sider. */
  onError?: () => void
  /** YouTube: der er trykket afspil, men sangen er ikke gået i gang endnu. */
  onWaiting?: (waiting: boolean) => void
}

export function MediaPlayer(props: PlayerProps) {
  const { kind, url, start, end } = props.media
  // Ny sang, ny afspiller: ellers sendes kommandoerne til en, der er ved at indlæse.
  if (kind === 'youtube') return <YouTubePlayer key={`${url}/${start}/${end}`} {...props} />
  if (kind === 'audio') return <AudioPlayer key={url} {...props} />
  return <FilePlayer {...props} />
}

/**
 * Lyd, som neonbjælkerne kan følge. Ligger filen på en anden adresse, f.eks. uploadet til Supabase, skal den give lov.
 * Gør den ikke det, hentes sangen igen uden, så den stadig kan høres; bjælkerne kører så den almindelige animation.
 */
function AudioPlayer(props: PlayerProps) {
  const [open, setOpen] = useState(true)
  const other = new URL(props.media.url, location.href).origin !== location.origin
  if (!other) return <FilePlayer {...props} />
  const refused = () => {
    setOpen(false)
    props.onAnalyser?.(null)
  }
  return <FilePlayer key={String(open)} {...props} crossOrigin={open} onAnalyser={open ? props.onAnalyser : undefined} onError={open ? refused : props.onError} />
}

/** Uploadet lyd eller video. */
function FilePlayer({ media, playing, nonce, loop, onAnalyser, onError, crossOrigin }: PlayerProps & { crossOrigin?: boolean }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null)
  const last = useRef<string | null>(null)
  const start = media.start ?? 0
  const stopAt = typeof loop === 'number' ? start + loop : (media.end ?? Infinity)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const run = `${nonce}/${loop}/${start}`
    // Korte udsnit begynder altid forfra; hele sangen fortsætter efter en pause.
    if (run !== last.current || typeof loop === 'number') el.currentTime = start
    last.current = run
    if (!playing) {
      el.pause()
      return
    }
    if (onAnalyser && media.kind === 'audio') onAnalyser(listenTo(el))
    void el.play().catch(() => {})
    let restart: ReturnType<typeof setTimeout> | undefined
    // Et interval i stedet for animationFrame, så det også holder takten, når vinduet er dækket.
    const watch = setInterval(() => {
      if (restart || (!el.ended && el.currentTime < stopAt)) return
      el.pause()
      if (loop === undefined) return
      restart = setTimeout(() => {
        restart = undefined
        el.currentTime = start
        void el.play().catch(() => {})
      }, LOOP_GAP_MS)
    }, 15)
    return () => {
      clearInterval(watch)
      clearTimeout(restart)
      el.pause()
    }
  }, [playing, nonce, loop, start, stopAt, media.kind, media.url, onAnalyser])

  if (media.kind === 'audio') return <audio ref={ref} src={media.url} crossOrigin={crossOrigin ? 'anonymous' : undefined} preload="auto" onError={onError} />
  return <video ref={ref} src={media.url} className="h-full w-full object-contain" playsInline preload="auto" />
}

/** Så ofte kaldes der på afspilleren, til den svarer. */
const YT_HELLO_MS = 250
/** Er sangen ikke i gang så længe efter et tryk på afspil, vises det. */
const YT_WAIT_MS = 700
/** Svarer den aldrig, prøver vi alligevel. */
const YT_HELLO_TIMEOUT_MS = 5000

/** YouTube styres via iframe-API'ets postMessage. Uploadede filer rammer udsnittene mest præcist. */
function YouTubePlayer({ media, playing, nonce, loop, onError, onWaiting }: PlayerProps) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [ready, setReady] = useState(false)
  const last = useRef<string | null>(null)
  const onInfo = useRef<(info: YouTubeInfo) => void>(() => {})
  const soundOnly = !!media.audioOnly
  const failed = useRef(onError)
  useEffect(() => {
    failed.current = onError
  })
  const id = youtubeId(media.url)
  const start = media.start ?? 0

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || typeof e.data !== 'string') return
      try {
        const m = JSON.parse(e.data) as { event?: string; info?: unknown }
        if (!m.event) return
        setReady(true)
        if (m.event === 'onError') return failed.current?.()
        if (m.event === 'onStateChange' && typeof m.info === 'number') return onInfo.current({ state: m.info })
        const info = m.info as { playerState?: unknown; currentTime?: unknown; videoData?: { errorCode?: unknown } | null } | null
        if (info?.videoData?.errorCode) failed.current?.()
        const state = typeof info?.playerState === 'number' ? info.playerState : undefined
        const time = typeof info?.currentTime === 'number' ? info.currentTime : undefined
        if (state !== undefined || time !== undefined) onInfo.current({ state, time })
      } catch {
        // ikke en besked til os
      }
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [])

  // Kald på afspilleren, til den svarer. Beskeder, der når frem før den er vågen, går tabt.
  useEffect(() => {
    if (ready) return
    const hello = () => ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*')
    hello()
    const again = setInterval(hello, YT_HELLO_MS)
    const giveUp = loaded ? setTimeout(() => setReady(true), YT_HELLO_TIMEOUT_MS) : undefined
    return () => {
      clearInterval(again)
      clearTimeout(giveUp)
    }
  }, [loaded, ready])

  useEffect(() => {
    if (!ready) return
    const cmd = (func: string, args: unknown[] = []) =>
      ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), '*')
    cmd('addEventListener', ['onStateChange'])
    cmd('addEventListener', ['onError'])
    if (!playing) {
      // Kun lyd: billedet er skjult, så ingen ser, at sangen gøres klar.
      if (last.current !== null || !soundOnly) return cmd('pauseVideo')
      const primed = primeSong(cmd, start)
      onInfo.current = primed.info
      return () => {
        primed.stop()
        onInfo.current = () => {}
      }
    }
    const run = `${nonce}/${loop}/${start}`
    const fresh = run !== last.current
    last.current = run
    const song = typeof loop === 'number' ? startSnippetLoop(cmd, start, loop) : startSong(cmd, { start, fresh, repeat: loop === null })
    // De korte bidder holder selv pauser, så her giver det ingen mening at vente på lyden.
    const slow = typeof loop === 'number' ? undefined : setTimeout(() => onWaiting?.(true), YT_WAIT_MS)
    let at: number | undefined
    onInfo.current = (info) => {
      song.info(info)
      if (info.time === undefined) return
      if (at !== undefined && info.time > at) {
        clearTimeout(slow)
        onWaiting?.(false)
      }
      at = info.time
    }
    return () => {
      clearTimeout(slow)
      onWaiting?.(false)
      song.stop()
      onInfo.current = () => {}
    }
  }, [ready, playing, nonce, loop, start, soundOnly, onWaiting])

  if (!id) return <div className="flex h-full items-center justify-center text-3xl text-red-400">Ugyldigt YouTube-link</div>
  const params = new URLSearchParams({
    enablejsapi: '1',
    controls: '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    origin: window.location.origin,
    ...(media.start ? { start: String(Math.floor(media.start)) } : {}),
    ...(media.end ? { end: String(Math.ceil(media.end)) } : {}),
  })
  return (
    <iframe
      ref={ref}
      className="h-full w-full"
      src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
      allow="autoplay; encrypted-media"
      onLoad={() => setLoaded(true)}
      title="YouTube"
    />
  )
}

/** Musikquiz: hvor langt er vi, og hvad er sangen værd lige nu? */
export function SnippetLadder({ snippets, active }: { snippets: Snippet[]; active: number }) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex gap-6">
        {snippets.map((s, i) => {
          const on = i === active
          return (
            <motion.div
              key={i}
              className={`flex flex-col items-center rounded-2xl border-4 px-9 py-3 font-retro font-black whitespace-nowrap ${
                on ? 'border-neon-yellow bg-neon-yellow text-black shadow-[0_0_50px_#ffe14d99]' : 'border-white/25 bg-black/70 text-white'
              }`}
              animate={{ scale: on ? 1.1 : 0.95, opacity: on ? 1 : i < active ? 0.3 : 0.75 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            >
              <span className="text-[38px] leading-tight">{snippetLabel(s).toUpperCase()}</span>
              <span className="text-[28px] leading-tight opacity-80">{snippetWorth(s)} POINT</span>
            </motion.div>
          )
        })}
      </div>
      <div className="font-retro text-[36px] leading-none font-black text-neon-yellow">
        {needsBoth(snippets[active]) ? 'I SKAL KUNNE BÅDE KUNSTNER OG TITEL' : 'KUNSTNER 1 POINT · TITEL 1 POINT'}
      </div>
    </div>
  )
}

const BARS = 24
const barColor = (i: number) => (i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#ff2bd6' : '#a855f7')

/** Neon-equalizer til lyd uden billede, i musikrunden med kassetten over. Med `analyser` følger bjælkerne selve lyden. */
export function Equalizer({ playing, tape, strip, analyser }: { playing: boolean; tape: boolean; /** Lav stribe uden luft over og under. */ strip?: boolean; analyser?: AnalyserNode | null }) {
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center gap-[4%] ${strip ? '' : 'pb-[6%]'}`}>
      {tape && <Cassette className="h-[56%] w-full shrink-0" spin={playing} />}
      <div className={`flex w-full items-center justify-center gap-[1.2%] px-[3%] ${tape ? 'h-[30%]' : strip ? 'h-[80%]' : 'h-[65%]'}`}>{analyser ? <SongBars analyser={analyser} /> : <PlainBars playing={playing} />}</div>
    </div>
  )
}

/** Bjælker, der følger bas og beat i sangen. */
function SongBars({ analyser }: { analyser: AnalyserNode }) {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const data = new Uint8Array(analyser.frequencyBinCount)
    const next = createBars(BARS, data.length, analyser.context.sampleRate)
    let frame = 0
    const draw = () => {
      analyser.getByteFrequencyData(data)
      next(data).forEach((h, i) => {
        const el = refs.current[i]
        if (el) el.style.height = `${10 + h * 90}%`
      })
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [analyser])
  return Array.from({ length: BARS }, (_, i) => (
    <div
      key={i}
      data-song-bar
      ref={(el) => {
        refs.current[i] = el
      }}
      className="max-w-8 flex-1 rounded-full"
      style={{ height: '10%', background: barColor(i), boxShadow: `0 0 18px ${barColor(i)}` }}
    />
  ))
}

/** Almindelig animation, når browseren ikke kan høre lyden, f.eks. fra YouTube. */
function PlainBars({ playing }: { playing: boolean }) {
  return Array.from({ length: BARS }, (_, i) => (
    <motion.div
      key={i}
      className="max-w-8 flex-1 rounded-full"
      style={{ background: barColor(i), boxShadow: `0 0 18px ${barColor(i)}` }}
      animate={playing ? { height: ['20%', `${40 + ((i * 53) % 55)}%`, '28%', `${60 + ((i * 31) % 40)}%`, '20%'] } : { height: '10%' }}
      transition={playing ? { duration: 1.1 + (i % 5) * 0.17, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
    />
  ))
}
