import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { CUE_DEFS, DEFAULT_CUES, resolveCues, type CueKey, type IntroCues } from '../../core/introCues'
import { useShow } from '../../core/store'
import { useHostAuth } from '../../core/useHostAuth'
import { INTRO_SRC, IntroScene } from '../screen/IntroScene'
import { STAGE_H, STAGE_W } from '../screen/Stage'
import { LoginForm } from './LoginForm'

export function IntroTimingPage() {
  const { showId = '' } = useParams()
  const { needsLogin, loading } = useHostAuth()
  useEffect(() => {
    document.title = 'Intro-timing · Gameshow'
  }, [])
  if (loading) return null
  if (needsLogin) return <LoginForm />
  return <IntroTiming showId={showId} />
}

const round = (n: number) => Math.round(n * 100) / 100

/** Tap-takt: afspil sangen og tryk mellemrum på hvert stikord. */
function IntroTiming({ showId }: { showId: string }) {
  const connect = useShow((s) => s.connect)
  const snapshot = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [cues, setCues] = useState<IntroCues>(DEFAULT_CUES)
  const [loadedFrom, setLoadedFrom] = useState<string | null>(null)
  const [tapIndex, setTapIndex] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const [preview, setPreview] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => connect(showId), [connect, showId])

  // Hent gemte tider én gang, når snapshot er indlæst.
  const savedKey = JSON.stringify(snapshot.introCues)
  useEffect(() => {
    if (loadedFrom === null || (loadedFrom !== savedKey && !saved)) {
      setCues(resolveCues(snapshot.introCues))
      setLoadedFrom(savedKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey])

  // Vis afspilningstid
  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (audioRef.current) setNow(audioRef.current.currentTime)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const tap = () => {
    const a = audioRef.current
    if (!a || tapIndex === null) return
    const key = CUE_DEFS[tapIndex].key
    setCues((c) => ({ ...c, [key]: round(a.currentTime) }))
    setSaved(false)
    const next = tapIndex + 1
    setTapIndex(next < CUE_DEFS.length ? next : null)
  }

  // Mellemrum = tap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' && tapIndex !== null) {
        e.preventDefault()
        tap()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const startTapping = () => {
    const a = audioRef.current
    if (!a) return
    setPreview(null)
    a.currentTime = 0
    void a.play()
    setTapIndex(0)
  }
  const stopAudio = () => {
    audioRef.current?.pause()
    setTapIndex(null)
  }
  const playFrom = (t: number) => {
    const a = audioRef.current
    if (!a) return
    setPreview(null)
    setTapIndex(null)
    a.currentTime = Math.max(0, t - 1.5)
    void a.play()
  }
  const set = (key: CueKey, v: number) => {
    setCues((c) => ({ ...c, [key]: round(Math.max(0, v)) }))
    setSaved(false)
  }
  const shiftAll = (d: number) => {
    setCues((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, round(Math.max(0, v + d))])) as IntroCues)
    setSaved(false)
  }

  const outOfOrder = CUE_DEFS.some((d, i) => i > 0 && cues[d.key] < cues[CUE_DEFS[i - 1].key])

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-3 pb-24 sm:p-6">
      <audio ref={audioRef} src={INTRO_SRC} preload="auto" onEnded={() => setTapIndex(null)} />
      <header>
        <Link to={`/host/${showId}`} className="text-sm text-white/60 underline">
          ← Kontrolpanel
        </Link>
        <h1 className="text-2xl font-black">Intro-timing</h1>
        <p className="text-white/60">
          Tryk <b>Start tapning</b>, og tryk så <b>mellemrum</b> (eller den store knap) præcis når hvert stikord kommer i sangen. Bagefter kan du
          finjustere, se en forhåndsvisning og gemme.
        </p>
      </header>

      <section className="card flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tapIndex === null ? (
            <button className="btn btn-pink text-lg" onClick={startTapping}>
              ● Start tapning
            </button>
          ) : (
            <button className="btn btn-ghost" onClick={stopAudio}>
              Stop
            </button>
          )}
          <span className="font-mono text-2xl tabular-nums">{now.toFixed(2)} s</span>
        </div>
        {tapIndex !== null && (
          <button className="btn btn-on min-h-28 text-2xl" onClick={tap}>
            TAP: {CUE_DEFS[tapIndex].label}
            <span className="ml-3 text-base opacity-60">(mellemrum)</span>
          </button>
        )}
      </section>

      <section className="card flex flex-col gap-1">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Stikord</h2>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-white/60">Ryk alle:</span>
            <button className="btn btn-ghost min-h-9 px-3" onClick={() => shiftAll(-0.05)}>
              −0,05
            </button>
            <button className="btn btn-ghost min-h-9 px-3" onClick={() => shiftAll(0.05)}>
              +0,05
            </button>
          </div>
        </div>
        {CUE_DEFS.map((d, i) => (
          <div
            key={d.key}
            className={`flex flex-wrap items-center gap-2 rounded-lg px-2 py-1 sm:flex-nowrap ${tapIndex === i ? 'bg-neon-cyan/20 ring-1 ring-neon-cyan' : ''}`}
          >
            <span className="w-full min-w-0 flex-1 text-sm sm:w-auto sm:text-base">{d.label}</span>
            <button className="btn btn-ghost min-h-9 px-2 text-sm" onClick={() => set(d.key, cues[d.key] - 0.05)}>
              −
            </button>
            <input
              className="input text-right tabular-nums"
              style={{ width: 96 }}
              type="number"
              step={0.05}
              value={cues[d.key]}
              onChange={(e) => set(d.key, Number(e.target.value))}
            />
            <button className="btn btn-ghost min-h-9 px-2 text-sm" onClick={() => set(d.key, cues[d.key] + 0.05)}>
              +
            </button>
            <button className="btn btn-ghost min-h-9 px-3 text-sm" onClick={() => playFrom(cues[d.key])} title="Afspil fra lidt før">
              ▶
            </button>
          </div>
        ))}
        {outOfOrder && <p className="text-sm text-yellow-300">Nogle stikord ligger før det forrige. Tjek rækkefølgen.</p>}
      </section>

      <section className="card flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-ghost"
            onClick={() => {
              stopAudio()
              setPreview(Date.now())
            }}
          >
            ▶ Forhåndsvis intro
          </button>
          {preview && (
            <button className="btn btn-ghost" onClick={() => setPreview(null)}>
              Luk forhåndsvisning
            </button>
          )}
          <button
            className="btn btn-pink"
            onClick={() => {
              dispatch({ type: 'show.introCues', cues })
              setSaved(true)
            }}
          >
            {saved ? '✓ Gemt' : 'Gem tider'}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setCues(DEFAULT_CUES)
              setSaved(false)
            }}
          >
            Nulstil til standard
          </button>
        </div>
        {preview && (
          <ScaledStage>
            <IntroScene
              key={preview}
              startedAt={preview}
              title={snapshot.title}
              subtitle={snapshot.subtitle}
              teams={snapshot.teams}
              cues={cues}
            />
          </ScaledStage>
        )}
        <p className="text-sm text-white/50">Tip: De fleste tapper lidt for sent. Hvis animationen kommer efter lyden, så tryk "Ryk alle −0,05" et par gange.</p>
      </section>
    </div>
  )
}

/** Et 1920×1080-lærred skaleret ned til boksens bredde. */
function ScaledStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / STAGE_W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="relative w-full overflow-hidden rounded-xl" style={{ height: STAGE_H * scale }}>
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}
