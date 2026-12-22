import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { snippetLabel, youtubeId, type LiveQuestion, type Media, type Snippet } from '../../core/content'
import { Cassette } from './Cassette'
import { usePreview } from './preview'

type Props = { q: LiveQuestion; width: number; height: number }

/** Viser spørgsmålets medie. Afspilning styres helt fra kontrolpanelet. */
export function MediaView({ q, width, height }: Props) {
  const preview = usePreview()
  const m = q.media
  // Billedets eget format, så rammen slutter tæt om det uden sorte kanter.
  const [ratio, setRatio] = useState<number | null>(null)
  if (!m) return null
  // Kassetten hører kun til musikrunden.
  const tape = /mixtape/i.test(q.roundTitle)
  const hidePicture = !!m.audioOnly && q.answer === null
  const box = { width, height }
  // Med svaret spilles hele sangen.
  const loop = q.snippet === undefined ? undefined : q.answer !== null ? null : m.snippets?.[q.snippet]?.seconds
  const player = <MediaPlayer media={m} playing={q.mediaPlaying} nonce={q.mediaNonce} loop={loop} />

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
      </div>
    )
  }

  if (preview) {
    return (
      <div className="relative rounded-3xl border-4 border-neon-pink/70 bg-[#0b0614]" style={box}>
        <Equalizer playing={q.mediaPlaying} tape={tape} />
        <div className="absolute inset-x-0 bottom-6 text-center font-retro text-[52px] font-bold">{q.mediaPlaying ? 'AFSPILLER' : 'PÅ PAUSE'}</div>
      </div>
    )
  }

  if (m.kind === 'audio') {
    return (
      <div className="relative" style={box}>
        {player}
        <Equalizer playing={q.mediaPlaying} tape={tape} />
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-4 border-neon-pink/70 bg-black shadow-[0_0_60px_#ff2bd655]" style={box}>
      {player}
      {hidePicture && (
        <div className="absolute inset-0 bg-[#0b0614]">
          <Equalizer playing={q.mediaPlaying} tape={tape} />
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
}

/** Pusterum mellem gentagelserne, så man kan høre, hvor udsnittet begynder. */
const LOOP_GAP_MS = 450

export function MediaPlayer(props: PlayerProps) {
  if (props.media.kind === 'youtube') return <YouTubePlayer {...props} />
  return <FilePlayer {...props} />
}

/** Uploadet lyd eller video. */
function FilePlayer({ media, playing, nonce, loop }: PlayerProps) {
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
  }, [playing, nonce, loop, start, stopAt])

  if (media.kind === 'audio') return <audio ref={ref} src={media.url} preload="auto" />
  return <video ref={ref} src={media.url} className="h-full w-full object-contain" playsInline preload="auto" />
}

const YT_PLAYING = 1
const YT_ENDED = 0
/** Melder YouTube ikke, at sangen spiller, tælles udsnittet fra her. */
const YT_START_TIMEOUT_MS = 2500

/** YouTube styres via iframe-API'ets postMessage. Uploadede filer rammer udsnittene mest præcist. */
function YouTubePlayer({ media, playing, nonce, loop }: PlayerProps) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const last = useRef(`${nonce}/${loop}`)
  const onState = useRef<(state: number) => void>(() => {})
  const id = youtubeId(media.url)
  const start = media.start ?? 0

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || typeof e.data !== 'string') return
      try {
        const m = JSON.parse(e.data) as { event?: string; info?: unknown }
        const state = m.event === 'onStateChange' ? m.info : (m.info as { playerState?: unknown } | null)?.playerState
        if (typeof state === 'number') onState.current(state)
      } catch {
        // ikke en besked til os
      }
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [])

  useEffect(() => {
    if (!ready) return
    const post = (msg: object) => ref.current?.contentWindow?.postMessage(JSON.stringify(msg), '*')
    const cmd = (func: string, args: unknown[] = []) => post({ event: 'command', func, args })
    post({ event: 'listening', id: 1, channel: 'widget' })
    const run = `${nonce}/${loop}`
    const fresh = run !== last.current
    last.current = run
    if (!playing) {
      cmd('pauseVideo')
      return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    if (typeof loop === 'number') {
      const cycle = () => {
        let counting = false
        const count = () => {
          if (counting) return
          counting = true
          clearTimeout(timer)
          timer = setTimeout(() => {
            cmd('pauseVideo')
            timer = setTimeout(cycle, LOOP_GAP_MS)
          }, loop * 1000)
        }
        onState.current = (s) => s === YT_PLAYING && count()
        cmd('seekTo', [start, true])
        cmd('playVideo')
        timer = setTimeout(count, YT_START_TIMEOUT_MS)
      }
      // Sæt på pause først, så en gammel "spiller"-besked ikke starter uret for tidligt.
      cmd('pauseVideo')
      timer = setTimeout(cycle, 150)
    } else {
      if (fresh) cmd('seekTo', [start, true])
      cmd('playVideo')
      if (loop === null)
        onState.current = (s) => {
          if (s !== YT_ENDED) return
          cmd('seekTo', [start, true])
          cmd('playVideo')
        }
    }
    return () => {
      clearTimeout(timer)
      onState.current = () => {}
    }
  }, [ready, playing, nonce, loop, start])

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
      // Afspilleren skal lige vågne, før den tager imod kommandoer.
      onLoad={() => setTimeout(() => setReady(true), 300)}
      title="YouTube"
    />
  )
}

/** Musikquiz: hvor langt er vi, og hvad er sangen værd lige nu? */
export function SnippetLadder({ snippets, active }: { snippets: Snippet[]; active: number }) {
  return (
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
            <span className="text-[28px] leading-tight opacity-80">{s.points} POINT</span>
          </motion.div>
        )
      })}
    </div>
  )
}

/** Neon-equalizer til lyd uden billede, i musikrunden med kassetten over. */
export function Equalizer({ playing, tape }: { playing: boolean; tape: boolean }) {
  const bars = 24
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[4%] pb-[6%]">
      {tape && <Cassette className="h-[56%] w-full shrink-0" spin={playing} />}
      <div className="flex h-[30%] w-full items-center justify-center gap-[1.2%] px-[3%]">
        {Array.from({ length: bars }, (_, i) => {
          const color = i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#ff2bd6' : '#a855f7'
          return (
            <motion.div
              key={i}
              className="max-w-6 flex-1 rounded-full"
              style={{ background: color, boxShadow: `0 0 18px ${color}` }}
              animate={playing ? { height: ['20%', `${40 + ((i * 53) % 55)}%`, '28%', `${60 + ((i * 31) % 40)}%`, '20%'] } : { height: '10%' }}
              transition={playing ? { duration: 1.1 + (i % 5) * 0.17, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
            />
          )
        })}
      </div>
    </div>
  )
}
