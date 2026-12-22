import { motion } from 'motion/react'
import { useEffect, useRef, type RefObject } from 'react'
import { youtubeId, type LiveQuestion } from '../../core/content'
import { usePreview } from './preview'

type Props = { q: LiveQuestion; width: number; height: number }

/** Viser spørgsmålets medie. Afspilning styres helt fra kontrolpanelet. */
export function MediaView({ q, width, height }: Props) {
  const preview = usePreview()
  const m = q.media
  if (!m) return null
  const hidePicture = !!m.audioOnly && q.answer === null
  const box = { width, height }

  if (m.kind === 'image') {
    return (
      <div className="relative overflow-hidden rounded-3xl border-4 border-neon-cyan/70 bg-black shadow-[0_0_60px_#00f0ff55]" style={box}>
        <img
          src={m.url}
          alt=""
          className="h-full w-full object-contain transition-transform duration-[1200ms] ease-out"
          style={q.zoom ? { transform: `scale(${q.zoom.scale})`, transformOrigin: `${q.zoom.x}% ${q.zoom.y}%` } : undefined}
        />
      </div>
    )
  }

  if (preview) {
    return (
      <div className="relative rounded-3xl border-4 border-neon-pink/70 bg-[#0b0614]" style={box}>
        <Equalizer playing={q.mediaPlaying} />
        <div className="absolute inset-x-0 bottom-6 text-center font-retro text-[52px] font-bold">{q.mediaPlaying ? 'AFSPILLER' : 'PÅ PAUSE'}</div>
      </div>
    )
  }

  if (m.kind === 'audio') {
    return (
      <div className="relative" style={box}>
        <AudioPlayer url={m.url} playing={q.mediaPlaying} nonce={q.mediaNonce} />
        <Equalizer playing={q.mediaPlaying} />
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-4 border-neon-pink/70 bg-black shadow-[0_0_60px_#ff2bd655]" style={box}>
      {m.kind === 'video' ? (
        <VideoPlayer url={m.url} playing={q.mediaPlaying} nonce={q.mediaNonce} />
      ) : (
        <YouTubePlayer url={m.url} start={m.start} end={m.end} playing={q.mediaPlaying} nonce={q.mediaNonce} />
      )}
      {hidePicture && (
        <div className="absolute inset-0 bg-[#0b0614]">
          <Equalizer playing={q.mediaPlaying} />
        </div>
      )}
    </div>
  )
}

function useMediaControl(ref: RefObject<HTMLMediaElement | null>, playing: boolean, nonce: number) {
  const lastNonce = useRef(nonce)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (nonce !== lastNonce.current) {
      lastNonce.current = nonce
      el.currentTime = 0
    }
    if (playing) void el.play().catch(() => {})
    else el.pause()
  }, [ref, playing, nonce])
}

function VideoPlayer({ url, playing, nonce }: { url: string; playing: boolean; nonce: number }) {
  const ref = useRef<HTMLVideoElement>(null)
  useMediaControl(ref, playing, nonce)
  return <video ref={ref} src={url} className="h-full w-full object-contain" playsInline preload="auto" />
}

function AudioPlayer({ url, playing, nonce }: { url: string; playing: boolean; nonce: number }) {
  const ref = useRef<HTMLAudioElement>(null)
  useMediaControl(ref, playing, nonce)
  return <audio ref={ref} src={url} preload="auto" />
}

/** YouTube styres via iframe-API'ets postMessage. Uploadede filer er plan A; YouTube er reserve. */
function YouTubePlayer(props: { url: string; start?: number; end?: number; playing: boolean; nonce: number }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const id = youtubeId(props.url)
  const cmd = (func: string, args: unknown[] = []) =>
    ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*')
  const lastNonce = useRef(props.nonce)

  useEffect(() => {
    if (props.nonce !== lastNonce.current) {
      lastNonce.current = props.nonce
      cmd('seekTo', [props.start ?? 0, true])
    }
    cmd(props.playing ? 'playVideo' : 'pauseVideo')
  }, [props.playing, props.nonce, props.start])

  if (!id) return <div className="flex h-full items-center justify-center text-3xl text-red-400">Ugyldigt YouTube-link</div>
  const params = new URLSearchParams({
    enablejsapi: '1',
    controls: '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    origin: window.location.origin,
    ...(props.start ? { start: String(props.start) } : {}),
    ...(props.end ? { end: String(props.end) } : {}),
  })
  return (
    <iframe
      ref={ref}
      className="h-full w-full"
      src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
      allow="autoplay; encrypted-media"
      // Når iframen er klar, gentag den aktuelle tilstand.
      onLoad={() => setTimeout(() => cmd(props.playing ? 'playVideo' : 'pauseVideo'), 300)}
      title="YouTube"
    />
  )
}

/** Neon-equalizer til lyd uden billede. */
export function Equalizer({ playing }: { playing: boolean }) {
  const bars = 24
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-3">
      {Array.from({ length: bars }, (_, i) => {
        const color = i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#ff2bd6' : '#a855f7'
        return (
          <motion.div
            key={i}
            className="w-6 rounded-full"
            style={{ background: color, boxShadow: `0 0 18px ${color}` }}
            animate={playing ? { height: [60, 120 + ((i * 53) % 260), 80, 200 + ((i * 31) % 160), 60] } : { height: 24 }}
            transition={playing ? { duration: 1.1 + (i % 5) * 0.17, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
          />
        )
      })}
    </div>
  )
}
