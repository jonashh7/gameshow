import type { Team } from './types'

/**
 * Teksterne til holdenes billeder. Der er tit flere personer på et billede, så alt handler om holdet som flok og aldrig om én person.
 * Hvert hold får sin egen tekst efter rækkefølgen i kontrolpanelet.
 */

const inOrder = (teams: Team[]) => [...teams].sort((a, b) => a.sort - b.sort)

/** Breaking news. Overskriften må højst være cirka 38 tegn, så den er på én linje. */
const REPORTS = [
  { source: 'KILDE TÆT PÅ HOLDET', text: '”De har ikke styr på det”', poll: 'Tror på holdet', percent: 4 },
  { source: 'AFSLØRING', text: 'De har øvet lyden hele vejen hertil', poll: 'Har forberedt sig', percent: 7 },
  { source: 'EKSPERT', text: '”Det kan kun gå én vej: ned”', poll: 'Chance for sejr', percent: 3 },
  { source: 'LIGE NU', text: 'Holdet er uenige om, hvem der råber', poll: 'Er enige', percent: 2 },
  { source: 'NABOEN', text: '”Vi troede, det var en bilalarm”', poll: 'Kan holde tonen', percent: 5 },
  { source: 'SIKRE KILDER', text: 'Ingen på holdet har læst reglerne', poll: 'Kender reglerne', percent: 0 },
  { source: 'POLITIET', text: '”Vi holder øje med alle på billedet”', poll: 'Ser uskyldige ud', percent: 6 },
  { source: 'NY MÅLING', text: 'Nul ud af ti kan genkende lyden', poll: 'Lyder som en buzzer', percent: 1 },
]
export type Report = (typeof REPORTS)[number] & { team: Team }
export const reportsFor = (teams: Team[], max = 4): Report[] => inOrder(teams).slice(0, max).map((team, i) => ({ ...REPORTS[i % REPORTS.length], team }))

const CRIMES = [
  { crime: 'For at svare, før de tænker', reward: 'En halv kransekage' },
  { crime: 'For at råbe højt og tage fejl', reward: '40 kroner og en lunken øl' },
  { crime: 'For at tage det sidste konfekt', reward: 'Et brugt bordbomberør' },
  { crime: 'For at hviske alt for højt', reward: 'To flade proseccoer' },
  { crime: 'For at påstå, at de vidste det', reward: 'En stjernekaster, brugt én gang' },
  { crime: 'For at give hinanden skylden', reward: 'Resten af dippen' },
  { crime: 'For at diskutere med dommeren', reward: 'Æren. Kun æren' },
  { crime: 'For at synge med på introen', reward: 'En kalender for 2025' },
]
export type Poster = (typeof CRIMES)[number] & { team: Team }
export const postersFor = (teams: Team[]): Poster[] => inOrder(teams).map((team, i) => ({ ...CRIMES[i % CRIMES.length], team }))
