/** Stikord i introsangen. Rækkefølgen er den rækkefølge, de tappes i på tap-takt-siden. */
export const CUE_DEFS = [
  { key: 'ladies', label: '"Mine damer og herrer..."' },
  { key: 'starting', label: '"nu starter..."' },
  { key: 'build', label: 'Build: riser/trommehvirvel starter' },
  { key: 'hook1', label: 'Hook: "JONAS\'S STORE NYTÅRS QUIZ!" (1. gang)' },
  { key: 'hook2', label: 'Hook: "JONAS\'S STORE NYTÅRS QUIZ!" (2. gang)' },
  { key: 'drop', label: 'Drop: stilheden starter' },
  { key: 'w1', label: '"Hvem"' },
  { key: 'w2', label: '"husker"' },
  { key: 'w3', label: '"to tusind og seksogtyve"' },
  { key: 'w4', label: '"bedst?"' },
  { key: 'ready', label: '"Er vi klar"' },
  { key: 'c1', label: '"1"' },
  { key: 'c2', label: '"2"' },
  { key: 'c3', label: '"3"' },
  { key: 'teams', label: 'Holdene kommer ind (musikken slår til igen)' },
  { key: 'go', label: '"Go!"' },
  { key: 'end', label: 'Hard cut (sidste lyd)' },
] as const

export type CueKey = (typeof CUE_DEFS)[number]['key']
export type IntroCues = Record<CueKey, number>

/** Gæt ud fra lydstyrken. Overskrives af det, Jonas tapper ind. */
export const DEFAULT_CUES: IntroCues = {
  ladies: 0.2,
  starting: 1.4,
  build: 3.6,
  hook1: 4.9,
  hook2: 9.5,
  drop: 15.4,
  w1: 15.9,
  w2: 16.3,
  w3: 16.7,
  w4: 17.6,
  ready: 19.6,
  c1: 20.2,
  c2: 20.45,
  c3: 20.7,
  teams: 20.8,
  go: 20.9,
  end: 22,
}

/** Fletter gemte tider med standardværdier (så nye stikord ikke mangler). */
export function resolveCues(saved: Partial<IntroCues> | null | undefined): IntroCues {
  const cues = { ...DEFAULT_CUES, ...(saved ?? {}) }
  // Tider gemt, før holdene fik deres eget stikord: læg dem lige efter "3", hvor musikken slår til igen.
  if (saved && saved.teams === undefined) cues.teams = Math.round(Math.min(cues.c3 + 0.35, cues.go) * 100) / 100
  return cues
}
