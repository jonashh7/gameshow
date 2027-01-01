import { Check, Trophy } from 'lucide-react'
import { useState } from 'react'
import { resultOf, saveResult } from '../../core/shows'
import { useShow } from '../../core/store'
import { supabase } from '../../core/supabase'

/** Gemmer stillingen, så den kan ses under Skift quiz, også når quizzen er genstartet. */
export function SaveResult() {
  const snapshot = useShow((s) => s.snapshot)
  const [saved, setSaved] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const result = resultOf(snapshot)
  if (!supabase || !result) return null
  const isSaved = saved === snapshot.events
  return (
    <div className="flex flex-col gap-1">
      <button
        className="btn tone c-yellow"
        disabled={busy || isSaved}
        onClick={async () => {
          setBusy(true)
          setError(null)
          try {
            await saveResult(supabase!, result)
            setSaved(snapshot.events)
          } catch (e) {
            setError((e as Error).message)
          }
          setBusy(false)
        }}
      >
        {isSaved ? <Check size={18} /> : <Trophy size={18} />} {isSaved ? 'Resultatet er gemt' : 'Gem resultatet'}
      </button>
      {error && <p className="text-sm text-red-400">Resultatet blev ikke gemt: {error}</p>}
    </div>
  )
}
