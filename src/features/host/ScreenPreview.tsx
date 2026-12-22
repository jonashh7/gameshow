import { useEffect } from 'react'
import { setSilent } from '../screen/sound'
import { PreviewContext } from '../screen/preview'
import { ScreenView } from '../screen/ScreenView'
import { ScaledStage } from '../screen/Stage'

/** Lille kopi af deltagerskærmen, uden lyd. Den tegnes fra de samme data, så den følger med med det samme. */
export function ScreenPreview({ showId }: { showId: string }) {
  useEffect(() => {
    setSilent(true)
    return () => setSilent(false)
  }, [])
  return (
    <PreviewContext value={true}>
      <div className="pointer-events-none select-none" role="img" aria-label="Preview af skærmen" data-preview inert>
        <ScaledStage>
          <ScreenView showId={showId} />
        </ScaledStage>
      </div>
    </PreviewContext>
  )
}
