export const newId = () => crypto.randomUUID()

export const TEAM_COLORS = [
  '#ff2bd6', // neonpink
  '#00f0ff', // turkis
  '#ffe14d', // gul
  '#a855f7', // lilla
  '#ff8a3d', // orange
  '#39ff88', // grøn
  '#ff4d6d', // rød
  '#4d7cff', // blå
]

export function nextColor(used: string[]): string {
  return TEAM_COLORS.find((c) => !used.includes(c)) ?? TEAM_COLORS[used.length % TEAM_COLORS.length]
}
