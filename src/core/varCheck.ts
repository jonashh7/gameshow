import type { Scene } from './types'

/**
 * VAR-tjekket: værtens nødknap, når nogen brokker sig. Det lægger sig over showet ligesom pausen,
 * og bagefter fortsætter showet, hvor det slap. Det nævnes ingen steder for gæsterne på forhånd.
 */
export type Verdict = 'medhold' | 'afvist'

const VERDICTS: Partial<Record<Scene, Verdict>> = { 'var-medhold': 'medhold', 'var-afvist': 'afvist' }

export const isVar = (scene: Scene) => scene === 'var' || scene in VERDICTS
/** null = dommeren kigger stadig. */
export const verdictOf = (scene: Scene): Verdict | null => VERDICTS[scene] ?? null

/** Billeder, der kun afbryder showet. Det, de ligger over, står i resumeScene. */
export const isInterruption = (scene: Scene) => scene === 'pause' || scene === 'black' || isVar(scene)
