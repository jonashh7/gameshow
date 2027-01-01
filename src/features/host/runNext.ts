import { useShow } from '../../core/store'
import type { NextRun } from '../../core/nextAction'
import {
  awardBelt, goToStep, goToStop, introPatch, openStop, revealAnswer, showBoard, showMap, showQuestion, showBreak, showNews, showRoundIntro, showTimer, setTurn, openPrizeWheel, showRules, popCorks,
} from './liveContent'
import { usePrepared } from './prepared'
import { closeWheel, pickWheelTeam } from './wheelActions'

/** Id på pladens felter i kontrolpanelet, så Næste-knappen kan føre hosten derhen. */
export const TILES_ID = 'pladens-felter'

/** Udfører det, Næste-knappen viser. */
export function runNext(run: NextRun) {
  const { snapshot, dispatch } = useShow.getState()
  const { live } = snapshot
  // Hold panelet på den runde, der er på skærmen, også hvis hosten har kigget på en anden.
  if ('round' in run && run.round && usePrepared.getState().roundId !== run.round.id) usePrepared.getState().select(run.round.id, null)

  switch (run.do) {
    case 'live':
      return dispatch({ type: 'live.set', patch: { isLive: true, ...introPatch() } })
    case 'intro':
      return dispatch({ type: 'live.set', patch: introPatch() })
    case 'map':
      return showMap()
    case 'scoreboard':
      return dispatch({ type: 'live.set', patch: { scene: 'scoreboard', resumeScene: null, corksAt: null } })
    case 'corks':
      return popCorks()
    case 'resume':
      return dispatch({ type: 'live.set', patch: { scene: live.resumeScene ?? 'scoreboard', resumeScene: null } })
    case 'content':
      return dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null } })
    case 'goto':
    case 'winner':
      return goToStop(run.stop)
    case 'open':
      return openStop(run.stop)
    case 'round-intro':
      return showRoundIntro(run.round)
    case 'rules':
      return showRules(run.round)
    case 'news':
      return showNews(run.round)
    case 'board':
      return showBoard(run.round)
    case 'pick-tile': {
      const roundId = live.content?.roundId
      if (roundId && usePrepared.getState().roundId !== roundId) usePrepared.getState().select(roundId, null)
      // Vent, til den rigtige runde er tegnet.
      setTimeout(() => document.getElementById(TILES_ID)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50)
      return
    }
    case 'question':
      return showQuestion(run.round, run.question)
    case 'break':
      return showBreak(run.round, run.question)
    case 'step':
      return goToStep(run.step)
    case 'answer':
      return revealAnswer()
    case 'timer-ready':
      return showTimer(run.round, run.turn)
    case 'wheel-team':
      return pickWheelTeam(run.teamId)
    case 'task-team':
      return setTurn(run.round, run.teamId)
    case 'belt':
      return awardBelt(run.teamId)
    case 'prize-wheel':
      return openPrizeWheel()
    case 'closeWheel':
      return closeWheel()
  }
}
