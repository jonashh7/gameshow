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
  { key: 'go', label: '"Go!"' },
  { key: 'teams', label: 'Holdene kommer ind (musikken slår til igen)' },
  { key: 'end', label: 'Sidste slag: titlen lander over holdene' },
] as const

export type CueKey = (typeof CUE_DEFS)[number]['key']
export type IntroCues = Record<CueKey, number>

/** Målt på sangen med talegenkendelse og lydudslag. Overskrives af tider, der gemmes under Intro-timing. */
export const DEFAULT_CUES: IntroCues = {
  ladies: 0.5,
  starting: 2.6,
  build: 3.3,
  hook1: 4.78,
  hook2: 8.1,
  drop: 10.02,
  w1: 10.5,
  w2: 10.77,
  w3: 11.18,
  w4: 13.9,
  ready: 15.18,
  c1: 15.82,
  c2: 16.22,
  c3: 16.65,
  go: 17.08,
  teams: 17.51,
  end: 20.5,
}

/** Fletter gemte tider med standardværdier (så nye stikord ikke mangler). */
export function resolveCues(saved: Partial<IntroCues> | null | undefined): IntroCues {
  const cues = { ...DEFAULT_CUES, ...(saved ?? {}) }
  // Tider gemt, før holdene fik deres eget stikord: læg dem lige efter "3", hvor musikken slår til igen.
  if (saved && saved.teams === undefined) cues.teams = Math.round(Math.min(cues.c3 + 0.35, cues.go) * 100) / 100
  return cues
}
