import { FolderOpen, Music, X } from 'lucide-react'
import { useState } from 'react'
import { useContent } from '../../core/contentStore'
import { keepSongs, removeSong, saveSongs, useSongNames } from '../../core/songFiles'
import { matchSongs, songQuestions } from '../../core/songMatch'

/** Vælg sangene som filer. De bliver i browseren på denne computer, og skærmen spiller dem i stedet for YouTube. */
export function SongFiles() {
  const content = useContent((s) => s.content)
  const names = useSongNames()
  const [message, setMessage] = useState<string | null>(null)
  const songs = songQuestions(content)
  if (songs.length === 0 || !names) return null
  const ready = songs.filter((q) => names[q.id]).length

  const save = async (picked: { questionId: string; file: File }[], unmatched: File[] = []) => {
    const notes = unmatched.length > 0 ? [`Passer ikke til en sang: ${unmatched.map((f) => f.name).join(', ')}. Vælg den ud for den rigtige sang herunder.`] : []
    try {
      if (picked.length > 0) {
        await saveSongs(picked)
        if (!(await keepSongs())) notes.push('Filerne er gemt, men browseren kan slette dem, hvis computeren mangler plads. Tjek listen her før showet.')
      }
    } catch {
      notes.push('Filerne kunne ikke gemmes i browseren. Er det et privat vindue, eller mangler computeren plads?')
    }
    setMessage(notes.join(' ') || null)
  }

  return (
    <section className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Music size={18} /> Sange på denne computer
        </h2>
        <span className={`text-sm font-semibold ${ready === songs.length ? 'text-green-400' : 'text-white/60'}`}>
          {ready} af {songs.length} klar
        </span>
      </div>
      <p className="text-sm text-white/60">
        Gør det i den browser, der viser skærmen. Filerne bliver på computeren og lægges ikke online. Så følger neonbjælkerne musikken. Sange uden fil spilles fra YouTube.
      </p>
      <label className="btn tone c-blue solid min-h-14 cursor-pointer">
        <FolderOpen size={20} /> Vælg alle sangene på én gang
        <input
          type="file"
          accept="audio/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            const { matched, unmatched } = matchSongs(files.map((f) => f.name), songs)
            void save([...matched].map(([questionId, i]) => ({ questionId, file: files[i] })), unmatched.map((i) => files[i]))
          }}
        />
      </label>
      {message && (
        <p role="status" className="rounded-xl bg-yellow-900/50 p-3 text-sm">
          {message}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {songs.map((q) => (
          <li key={q.id} className="flex items-center gap-2 rounded-xl bg-black/25 px-3 py-2">
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{q.answer || q.prompt}</div>
              <div className={`truncate text-xs ${names[q.id] ? 'text-green-400' : 'text-white/50'}`}>{names[q.id] ?? 'YouTube'}</div>
            </div>
            <label className="btn tone c-slate min-h-10 shrink-0 cursor-pointer px-3 text-sm">
              {names[q.id] ? 'Skift' : 'Vælg fil'}
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) void save([{ questionId: q.id, file }])
                }}
              />
            </label>
            {names[q.id] && (
              <button className="btn tone c-slate min-h-10 shrink-0 px-3" aria-label={`Fjern filen til ${q.answer}`} title="Fjern filen, og brug YouTube" onClick={() => void removeSong(q.id).catch(() => setMessage('Filen kunne ikke fjernes.'))}>
                <X size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
