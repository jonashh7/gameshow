import { useState } from 'react'
import { copyShow, slug, type ShowInfo } from '../../core/shows'
import { copySongs } from '../../core/songFiles'
import { supabase } from '../../core/supabase'

/** Laver en ny quiz ud fra en anden. Den gamle bliver ikke rørt. */
export function CopyDialog({ show, onClose, onCopied }: { show: ShowInfo; onClose: () => void; onCopied: () => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [songsFailed, setSongsFailed] = useState(false)
  const id = slug(name)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={busy ? undefined : onClose}>
      <form
        role="dialog"
        aria-modal="true"
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-white/20 bg-[#1a0d26] p-5"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError(null)
          try {
            const ids = await copyShow(supabase!, show.id, id, name.trim())
            // Quizzen er kopieret, selvom sangfilerne på computeren skulle drille.
            const ok = await copySongs(ids).then(() => true, () => false)
            if (ok) return onCopied()
            setSongsFailed(true)
          } catch (err) {
            setError((err as Error).message)
          }
          setBusy(false)
        }}
      >
        <h2 className="text-xl font-black">Kopiér "{show.title}"</h2>
        {songsFailed ? (
          <>
            <p>Quizzen er kopieret, men sangfilerne på denne computer fulgte ikke med. Læg dem ind igen i kontrolpanelet.</p>
            <button type="button" className="btn btn-pink" onClick={onCopied}>OK</button>
          </>
        ) : (
          <>
            <p className="text-sm text-white/70">Runder, spørgsmål og sange følger med. Hold og point begynder forfra, og originalen ændres ikke. Gør det på showcomputeren, hvis der ligger sangfiler på den.</p>
            <label className="flex flex-col gap-1 text-sm text-white/60">
              Den nye quiz hedder
              <input autoFocus className="rounded-lg bg-white/10 px-3 py-2 text-base text-white" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </label>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn tone c-slate" disabled={busy} onClick={onClose}>Annullér</button>
              <button className="btn tone c-pink solid" disabled={busy || id.length < 3}>{busy ? 'Kopierer…' : 'Kopiér'}</button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}
