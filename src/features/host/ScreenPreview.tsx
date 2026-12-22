import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { setSilent } from '../screen/sound'
import { PreviewContext } from '../screen/preview'
import { ScreenView } from '../screen/ScreenView'
import { ScaledStage } from '../screen/Stage'

/** Lille kopi af deltagerskærmen, uden lyd. Den tegnes fra de samme data, så den følger med med det samme. */
export function ScreenPreview({ showId }: { showId: string }) {
  // Telefoner og tablets løber let tør for hukommelse, når hele skærmen tegnes en ekstra gang. Der er den slået fra.
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const [on, setOn] = useState(!touch)
  useEffect(() => {
    setSilent(true)
    return () => setSilent(false)
  }, [])
  if (!on)
    return (
      <button className="btn tone c-slate min-h-12 px-2 text-xs" onClick={() => setOn(true)}>
        <Eye size={16} /> Vis preview
      </button>
    )
  const preview = (
    <PreviewContext value={true}>
      <div className="pointer-events-none select-none" role="img" aria-label="Preview af skærmen" data-preview inert>
        <ScaledStage>
          <ScreenView showId={showId} />
        </ScaledStage>
      </div>
    </PreviewContext>
  )
  if (!touch) return preview
  return (
    <div className="flex flex-col gap-1">
      {preview}
      <button className="btn tone c-slate min-h-9 px-2 text-xs" onClick={() => setOn(false)}>
        <EyeOff size={14} /> Skjul preview
      </button>
    </div>
  )
}
