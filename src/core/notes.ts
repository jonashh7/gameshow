export interface NoteSection {
  title: string
  items: string[]
}

/**
 * Deler værtens note op i afsnit. En linje med "# " er en overskrift, og hver linje under den er et punkt ("- " foran er valgfrit).
 * En almindelig note uden overskrifter giver ingen afsnit og vises som før.
 */
export function noteSections(notes: string): NoteSection[] {
  const out: NoteSection[] = []
  for (const raw of notes.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('# ')) out.push({ title: line.slice(2).trim(), items: [] })
    else if (out.length) out.at(-1)!.items.push(line.replace(/^-\s+/, ''))
    else return []
  }
  return out.filter((s) => s.items.length > 0)
}
