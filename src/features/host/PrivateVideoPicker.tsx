import { FileVideo, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { hasPrivateVideo, removePrivateVideo, uploadPrivateVideo } from '../../core/privateVideo'
import { supabase } from '../../core/supabase'

const MAX_MB = 50

/** Upload en introvideo, som kun showets ejer har adgang til. Skærmen spiller den i stedet for hjemmesidens version. */
export function PrivateVideoPicker({ showId, name }: { showId: string; name: string }) {
  const [state, setState] = useState<'loading' | 'none' | 'ready' | 'busy'>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    let gone = false
    hasPrivateVideo(supabase, showId, name).then(
      (has) => !gone && setState(has ? 'ready' : 'none'),
      () => {
        if (gone) return
        setState('none')
        setError('Kunne ikke se, om videoen er lagt op. Tjek nettet, og genindlæs siden.')
      },
    )
    return () => {
      gone = true
    }
  }, [showId, name])

  // Uden Supabase er der ikke noget privat sted at lægge videoen.
  const db = supabase
  if (!db) return null

  const run = async (work: () => Promise<void>, after: 'none' | 'ready', failed: string) => {
    const before = state
    setError(null)
    setState('busy')
    try {
      await work()
      setState(after)
    } catch {
      setState(before)
      setError(failed)
    }
  }

  const pick = (file: File) => {
    if (!file.type.startsWith('video/')) return setError('Filen er ikke en video.')
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Videoen må højst fylde ${MAX_MB} MB.`)
    void run(() => uploadPrivateVideo(db, showId, name, file), 'ready', 'Videoen blev ikke lagt op. Prøv igen.')
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/20 p-3 text-sm">
      <span className="min-w-0 flex-1 basis-56 text-white/70">
        {state === 'loading' && 'Leder efter din private introvideo …'}
        {state === 'busy' && 'Arbejder … lad siden være åben.'}
        {state === 'ready' && 'Skærmen spiller din private introvideo.'}
        {state === 'none' && 'Skærmen spiller den tegnede introvideo. Læg din egen op her. Den kan kun hentes med dit login.'}
      </span>
      <label className={`btn tone c-purple min-h-10 cursor-pointer text-sm ${state === 'busy' ? 'pointer-events-none opacity-50' : ''}`}>
        <FileVideo size={16} /> {state === 'ready' ? 'Skift video' : 'Læg video op'}
        <input
          type="file"
          accept="video/*"
          className="sr-only"
          disabled={state === 'busy'}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) pick(f)
          }}
        />
      </label>
      {state === 'ready' && (
        <button
          className="btn tone c-slate min-h-10 text-sm"
          onClick={() => window.confirm('Fjern den private video?') && void run(() => removePrivateVideo(db, showId, name), 'none', 'Videoen kunne ikke fjernes.')}
        >
          <Trash2 size={16} /> Fjern
        </button>
      )}
      {error && <p className="w-full text-red-300">{error}</p>}
    </div>
  )
}
