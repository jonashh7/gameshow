import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useShow } from '../../core/store'
import { useIntroOver, useSongOver } from '../../core/useIntroOver'
import { isWrestling } from '../../core/belt'
import { loadPhotos } from './champagneArt'
import { setMasks } from './roundIntros/aftraekker'
import { prepareIntros } from './roundIntros/prepare'
import { ContentScene } from './ContentScene'
import { Feedback } from './Feedback'
import { IntroScene } from './IntroScene'
import { scoresHidden, showsScoreBar } from '../../core/feedback'
import { isVar } from '../../core/varCheck'
import { canSignUp } from '../../core/types'
import { CHAMPAGNE_SECONDS } from '../../core/champagne'
import { LeadChange } from './LeadChange'
import { PauseScene } from './Scenes'
import { ScoreboardScene } from './ScoreboardScene'
import { SecretScores } from './SecretScores'
import { PowerupPop } from './PowerupPop'
import { WaitingScene } from './WaitingScene'
import { ScoreBar } from './ScoreBar'
import { ScorePops } from './ScorePops'
import { useScreenLive } from './useScreenLive'
import { VarScene } from './VarScene'
import { WheelScene } from './WheelScene'
import { WinnerScene } from './WinnerScene'

/** Alt, deltagerskærmen viser lige nu. */
export function ScreenView({ showId }: { showId: string }) {
  const { teams, events, title, endText } = useShow((s) => s.snapshot)
  const live = useScreenLive()
  useEffect(() => loadPhotos(teams), [teams])
  const wrestling = isWrestling(showId)
  useEffect(() => {
    setMasks(wrestling)
    if (wrestling) void prepareIntros() // maskerne skal også være tegnet på forhånd
  }, [wrestling])
  const introOver = useIntroOver(live.scene === 'intro' ? live.introStartedAt : null)
  const chosen = !live.isLive || (live.scene === 'intro' && live.introStartedAt === null) ? 'waiting' : live.scene
  // Efter introen kommer spillepladen af sig selv, så hosten kan forklare reglerne.
  const scene = chosen === 'intro' && introOver && live.content?.kind === 'map' ? 'content' : chosen
  const corksOver = useSongOver(live.corksAt, CHAMPAGNE_SECONDS)
  const secret = scoresHidden(live)
  const popping = !secret && scene === 'scoreboard' && live.corksAt !== null && !corksOver && teams.length > 1
  const bar = showsScoreBar({ ...live, scene }, teams)

  return (
    <>
      <AnimatePresence mode="sync">
        <motion.div
          key={isVar(scene) ? 'var' : scene === 'scoreboard' ? `scoreboard${live.corksAt}` : scene}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {scene === 'intro' && (
            <IntroScene startedAt={live.introStartedAt!} title={title} teams={teams} edition={wrestling} />
          )}
          {scene === 'waiting' && <WaitingScene showId={showId} teams={teams} signup={canSignUp(live)} />}
          {scene === 'pause' && <PauseScene />}
          {isVar(scene) && <VarScene live={{ ...live, scene }} teams={teams} events={events} />}
          {scene === 'scoreboard' && secret && <SecretScores teams={teams} />}
          {scene === 'scoreboard' && !secret && <ScoreboardScene startedAt={teams.length > 1 ? live.corksAt : null} teams={teams} events={events} ring={wrestling} />}
          {scene === 'wheel' && <WheelScene wheel={live.wheel} teams={teams} />}
          {scene === 'winner' && <WinnerScene key={live.winnerAt} startedAt={live.winnerAt ?? 0} teams={teams} events={events} endText={endText} belt={wrestling} />}
          {scene === 'content' && <ContentScene content={live.content} teams={teams} />}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{bar && <ScoreBar key="bar" teams={teams} events={events} secret={secret} belt={wrestling} />}</AnimatePresence>

      {/* Panikknap: sort skærm lægges øverst med det samme, uden at vente på overgange. */}
      {scene === 'black' && <div className="absolute inset-0 z-10 bg-black" />}

      {live.isLive && scene !== 'black' && scene !== 'intro' && <ScorePops teams={teams} events={events} hidden={scene === 'scoreboard' && !secret} raised={bar} />}
      {/* Et nyt førerhold vises først, når champagnen er åbnet. */}
      {!popping && <LeadChange teams={teams} events={events} live={{ ...live, scene }} slam={wrestling} />}
      <Feedback events={events} live={live} />
      <PowerupPop teams={teams} hidden={!live.isLive || scene === 'black' || scene === 'intro'} />
    </>
  )
}
