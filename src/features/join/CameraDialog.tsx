import { Camera, SwitchCamera, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { frameToTeamPhoto } from './photo'

type Facing = 'user' | 'environment'

/**
 * Kameraet på selve siden. Selfiekameraet vises som et spejl, og billedet gemmes, præcis som det ses.
 * Telefonens egen kamera-app vender billedet forskelligt fra telefon til telefon, så den er kun reserve (`fallback`).
 */
export function CameraDialog({ onPhoto, onClose, fallback }: { onPhoto: (photo: string) => void; onClose: () => void; fallback: ReactNode }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [facing, setFacing] = useState<Facing>('user')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  // Bagkameraet må ikke spejles: så står tekst omvendt.
  const mirror = facing === 'user'

  useEffect(() => {
    let stream: MediaStream | null = null
    let closed = false
    const stop = () => stream?.getTracks().forEach((t) => t.stop())
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } } })
        const video = videoRef.current
        if (closed || !video) return stop()
        video.srcObject = stream
        await video.play()
      } catch {
        if (!closed) setFailed(true)
      }
    }
    void start()
    return () => {
      closed = true
      stop()
    }
  }, [facing])

  const shoot = () => {
    try {
      onPhoto(frameToTeamPhoto(videoRef.current!, { mirror }))
    } catch {
      setFailed(true)
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Tag holdbillede" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-night p-5">
      {failed ? (
        <>
          <p className="max-w-sm text-center text-lg">Siden kan ikke bruge kameraet her. I kan tage billedet med telefonens eget kamera i stedet.</p>
          {fallback}
          <button type="button" className="btn tone c-slate" onClick={onClose}>
            <X size={18} /> Annuller
          </button>
        </>
      ) : (
        <>
          <video
            ref={videoRef}
            muted
            playsInline
            onPlaying={() => setReady(true)}
            className={`aspect-square w-full max-w-[min(28rem,65dvh)] rounded-2xl border-4 border-white/30 bg-black object-cover ${mirror ? '-scale-x-100' : ''}`}
          />
          <div className="grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-4">
            <button type="button" className="btn tone c-slate justify-self-end" onClick={onClose}>
              <X size={18} /> Annuller
            </button>
            <button
              type="button"
              aria-label="Tag billedet"
              disabled={!ready}
              className="flex size-20 items-center justify-center rounded-full border-4 border-white bg-neon-pink text-black disabled:opacity-40"
              onClick={shoot}
            >
              <Camera size={34} />
            </button>
            <button
              type="button"
              className="btn tone c-slate justify-self-start"
              onClick={() => {
                setReady(false)
                setFacing(mirror ? 'environment' : 'user')
              }}
            >
              <SwitchCamera size={18} /> Skift
            </button>
          </div>
        </>
      )}
    </div>
  )
}
