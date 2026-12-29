import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { loadSealed } from '../../core/sealedVideo'
import { JINGLE_INTROS } from '../../core/music'
import { useShow } from '../../core/store'
import { INTRO_SRC } from './IntroScene'
import { WINNER_SRC } from './WinnerScene'
import { ScreenView } from './ScreenView'
import { BackgroundMusic } from './BackgroundMusic'
import { NEWS_SRC } from './BreakingNews'
import { MIXTAPE_SRC } from './MixtapeIntro'
import { jingleSrc } from './roundIntros'
import { prepareIntros } from './roundIntros/prepare'
import { loadSong, songUrl } from './songs'
import { FrameMeter } from './FrameMeter'
import { FINALE_LOOP_SRC } from './finaleLoop'
import { WHEEL_SRC } from './WheelIntro'
import { loadFx, unlockSound } from './sound'
import { Stage } from './Stage'
import { useWakeLock } from '../useWakeLock'

/** Deltagerskærmen. Viser KUN det, hosten har sendt live. Ingen knapper, ingen svar. */
export function ScreenPage() {
  const { showId = '' } = useParams()
  const connect = useShow((s) => s.connect)

  // Hent sangene og tegn introerne med det samme, så de er klar, når hosten skal bruge dem.
  useEffect(() => {
    loadSong(INTRO_SRC).then(() => Object.assign(window, { introSong: songUrl(INTRO_SRC) })).catch(() => {}) // introen har sin egen side i en iframe
    for (const src of [WINNER_SRC, MIXTAPE_SRC, WHEEL_SRC, NEWS_SRC, ...JINGLE_INTROS.map(jingleSrc)]) loadSong(src).catch(() => {})
    new Audio(FINALE_LOOP_SRC).preload = 'auto'
    void prepareIntros()
    void loadFx()
    // Prøves igen, når finalen starter.
    loadSealed('finale').catch(() => {})
    loadSealed('finale', 'loop').catch(() => {})
  }, [])
  const [started, setStarted] = useState(false)

  useEffect(() => connect(showId), [connect, showId])
  useWakeLock(true) // styres showet fra en telefon, rører ingen ved computeren hele aftenen
  useEffect(() => {
    document.title = 'Skærm · Gameshow'
  }, [])

  return (
    <Stage>
      <ScreenView showId={showId} />
      <BackgroundMusic />
      <FrameMeter />

      {!started && (
        // Browsere kræver et klik før lyd og fuldskærm. Klikket låser begge op.
        <button
          className="absolute inset-0 flex cursor-pointer items-end justify-center bg-black/30 pb-[180px]"
          onClick={() => {
            setStarted(true)
            unlockSound()
            void document.documentElement.requestFullscreen?.().catch(() => {})
          }}
        >
          <span className="rounded-full border-2 border-neon-cyan bg-black/80 px-14 py-6 font-retro text-[40px] text-neon-cyan">
            Klik for fuldskærm og lyd
          </span>
        </button>
      )}
    </Stage>
  )
}
