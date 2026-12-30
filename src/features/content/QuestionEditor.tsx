import { useState } from 'react'
import { DEFAULT_SNIPPETS, guessMediaKind, MEDIA_KINDS, snippetLabel, snippetsOf, type Media, type MediaKind, type Question, type Snippet } from '../../core/content'
import { useContent } from '../../core/contentStore'
import { canUseSongFile } from '../../core/songMatch'
import { useSongUrl } from '../../core/songFiles'
import { supabase } from '../../core/supabase'
import { uploadMedia } from '../../core/sync/contentRemote'
import { MediaPlayer } from '../screen/MediaView'
import { Check, Field } from './ContentPage'

const KIND_LABEL: Record<MediaKind, string> = { image: 'Billede', video: 'Video', audio: 'Lyd', youtube: 'YouTube' }

export function QuestionEditor({ q, index, prev, next, isBoard }: { q: Question; index: number; prev?: Question; next?: Question; isBoard?: boolean }) {
  const { saveQuestions, removeQuestion, showId } = useContent()
  const [open, setOpen] = useState(!q.prompt && !q.media)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const save = (patch: Partial<Question>) => saveQuestions([{ ...q, ...patch }])
  const saveMedia = (patch: Partial<Media> | null) =>
    save({ media: patch === null ? null : ({ kind: 'image', url: '', ...q.media, ...patch } as Media) })
  const swap = (other?: Question) => other && saveQuestions([{ ...q, sort: other.sort }, { ...other, sort: q.sort }])

  return (
    <div className="rounded-xl bg-black/25 p-3">
      <div className="flex items-center gap-2">
        <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen((o) => !o)}>
          <span className="text-white/40">{open ? '▾' : '▸'}</span>
          <span className="w-6 text-white/50">{index + 1}</span>
          {isBoard && <span className="shrink-0 font-bold text-neon-cyan">{q.category || 'Uden kategori'}</span>}
          <span className="truncate">{q.prompt || (q.media ? KIND_LABEL[q.media.kind] : 'Tomt spørgsmål')}</span>
          {q.answer && <span className="truncate text-sm text-green-300">→ {q.answer}</span>}
        </button>
        <button className="btn btn-ghost min-h-9 px-3" disabled={!prev} onClick={() => swap(prev)} aria-label="Flyt op">
          ↑
        </button>
        <button className="btn btn-ghost min-h-9 px-3" disabled={!next} onClick={() => swap(next)} aria-label="Flyt ned">
          ↓
        </button>
      </div>

      {open && (
        <div className="mt-3 flex flex-col gap-3">
          {isBoard && (
            <Field label="Kategori (står på feltet, så hold den kort)">
              <input
                className="input"
                maxLength={40}
                defaultValue={q.category}
                onBlur={(e) => e.target.value.trim() !== q.category && save({ category: e.target.value.trim() })}
              />
            </Field>
          )}
          <Field label="Spørgsmål / udsagn (vises på skærmen)">
            <textarea className="input min-h-20" defaultValue={q.prompt} onBlur={(e) => e.target.value !== q.prompt && save({ prompt: e.target.value })} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Svar (kun for dig, indtil du afslører det)">
              <input className="input" defaultValue={q.answer} onBlur={(e) => e.target.value !== q.answer && save({ answer: e.target.value })} />
            </Field>
            <Field label={snippetsOf(q).length ? 'Point (styres af sangens bidder)' : 'Point (tom = rundens standard)'}>
              <input
                className="input"
                type="number"
                disabled={snippetsOf(q).length > 0}
                defaultValue={q.points ?? ''}
                onBlur={(e) => {
                  const v = e.target.value.trim() === '' ? null : Math.round(Number(e.target.value))
                  if (v !== q.points && (v === null || Number.isFinite(v))) save({ points: v })
                }}
              />
            </Field>
          </div>

          <Field label="Noter til quizmaster (vises aldrig på skærmen)">
            <textarea className="input min-h-14" defaultValue={q.notes} onBlur={(e) => e.target.value !== q.notes && save({ notes: e.target.value })} />
          </Field>

          <Field label="Ledetråde, én pr. linje (afsløres én ad gangen)">
            <textarea
              className="input min-h-16"
              defaultValue={q.clues.join('\n')}
              onBlur={(e) => {
                const clues = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)
                if (clues.join('\n') !== q.clues.join('\n')) save({ clues })
              }}
            />
          </Field>

          {!q.media && (
            <Check label="Holdene kan svare på mobilen med QR-kode (JA/NEJ-knapper, hvis svaret er ja eller nej)" checked={q.phoneAnswer} onChange={(v) => save({ phoneAnswer: v })} />
          )}

          {/* Medie */}
          <div className="flex flex-col gap-2 rounded-lg border border-white/10 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-white/60">Medie:</span>
              {(['none', ...MEDIA_KINDS] as const).map((k) => (
                <button
                  key={k}
                  className={`btn min-h-9 px-3 text-sm ${(q.media?.kind ?? 'none') === k ? 'btn-on' : 'btn-ghost'}`}
                  onClick={() => (k === 'none' ? save({ media: null, zoom: null }) : saveMedia({ kind: k }))}
                >
                  {k === 'none' ? 'Intet' : KIND_LABEL[k]}
                </button>
              ))}
            </div>

            {q.media && (
              <>
                <div className="flex gap-2">
                  <input
                    key={q.media.url}
                    className="input"
                    placeholder={q.media.kind === 'youtube' ? 'YouTube-link' : 'Link til fil, eller upload'}
                    defaultValue={q.media.url}
                    onBlur={(e) => {
                      const url = e.target.value.trim()
                      if (url !== q.media!.url) saveMedia({ url, kind: url ? guessMediaKind(url) : q.media!.kind })
                    }}
                  />
                  {q.media.kind !== 'youtube' && (
                    <label className={`btn btn-ghost shrink-0 cursor-pointer ${!supabase || uploading ? 'pointer-events-none opacity-40' : ''}`}>
                      {uploading ? 'Uploader…' : 'Upload'}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*,video/*,audio/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0]
                          e.target.value = ''
                          if (!f || !supabase) return
                          setUploading(true)
                          setUploadError(null)
                          try {
                            const url = await uploadMedia(supabase, showId, f)
                            saveMedia({ url, kind: guessMediaKind(f.name, f.type) })
                          } catch (err) {
                            setUploadError((err as Error).message)
                          } finally {
                            setUploading(false)
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
                {uploadError && <p className="text-sm text-red-400">Upload fejlede: {uploadError}</p>}

                {q.media.kind !== 'image' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Start (sek.)">
                      <input
                        className="input"
                        type="number"
                        step="any"
                        min={0}
                        defaultValue={q.media.start ?? ''}
                        onBlur={(e) => saveMedia({ start: seconds(e.target.value) })}
                      />
                    </Field>
                    <Field label="Slut (sek.)">
                      <input
                        className="input"
                        type="number"
                        step="any"
                        min={0}
                        defaultValue={q.media.end ?? ''}
                        onBlur={(e) => saveMedia({ end: seconds(e.target.value) })}
                      />
                    </Field>
                  </div>
                )}

                {(q.media.kind === 'video' || q.media.kind === 'youtube') && (
                  <Check
                    label="Skjul billedet indtil svaret afsløres (kun lyd)"
                    checked={!!q.media.audioOnly}
                    onChange={(v) => saveMedia({ audioOnly: v })}
                  />
                )}

                {q.media.kind !== 'image' && <SnippetEditor questionId={q.id} media={q.media} onChange={(snippets) => saveMedia({ snippets })} />}

                {q.media.kind === 'image' && (
                  <>
                    <Check
                      label="Zoom ud-billede (starter zoomet ind)"
                      checked={!!q.zoom}
                      onChange={(v) => save({ zoom: v ? { start: 6, x: 50, y: 50 } : null })}
                    />
                    {q.zoom && q.media.url && <ZoomPicker q={q} onChange={(zoom) => save({ zoom })} />}
                  </>
                )}

                {q.media.kind === 'image' && !q.zoom && q.category && <p className="text-sm text-white/60">I Fri kategori vises billedet først sammen med svaret.</p>}
                {q.media.url && q.media.kind === 'image' && !q.zoom && (
                  <img src={q.media.url} alt="" className="max-h-48 self-start rounded-lg" />
                )}
                {q.media.url && q.media.kind === 'audio' && <audio src={q.media.url} controls className="w-full" />}
                {q.media.url && q.media.kind === 'video' && <video src={q.media.url} controls className="max-h-48 self-start rounded-lg" />}
              </>
            )}
          </div>

          <button
            className={`btn ${confirmDelete ? 'btn-danger' : 'btn-ghost'} self-start`}
            onClick={() => {
              if (confirmDelete) removeQuestion(q.id)
              else {
                setConfirmDelete(true)
                setTimeout(() => setConfirmDelete(false), 3000)
              }
            }}
          >
            {confirmDelete ? 'Tryk igen for at slette' : 'Slet spørgsmål'}
          </button>
        </div>
      )}
    </div>
  )
}

/** Tomt felt = ikke angivet. */
const seconds = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? undefined : Math.max(0, Math.round(Number(v) * 10) / 10))

/** Musikquiz: hvor lange bidder af sangen spilles i loop, og hvad er hver bid værd? */
function SnippetEditor({ questionId, media, onChange }: { questionId: string; media: Media; onChange: (s: Snippet[] | undefined) => void }) {
  const [test, setTest] = useState<number | null>(null)
  const list = media.snippets ?? []
  // Lyt til det samme, som skærmen spiller: filen på computeren, hvis den er der.
  const file = useSongUrl(canUseSongFile(media) ? questionId : null)
  const played: Media = file ? { ...media, kind: 'audio', url: file } : media
  const set = (i: number, patch: Partial<Snippet>) => onChange(list.map((s, k) => (k === i ? { ...s, ...patch } : s)))
  return (
    <div className="flex flex-col gap-2">
      <Check label="Spil sangen i bidder" checked={list.length > 0} onChange={(v) => onChange(v ? DEFAULT_SNIPPETS : undefined)} />
      {list.length > 0 && (
        <>
          <p className="text-sm text-white/60">Hver bid begynder ved "Start" og spiller i loop. Tomt felt = hele sangen. En bid kræver både kunstner og titel. For hele sangen er den ene nok.</p>
          {list.map((s, i) => (
            <div key={`${i}-${s.seconds}-${s.points}`} className="grid grid-cols-[1fr_1fr_auto_auto] items-end gap-2">
              <Field label="Sekunder">
                <input
                  className="input"
                  type="number"
                  min={0.2}
                  step="any"
                  placeholder="Hele"
                  defaultValue={s.seconds ?? ''}
                  onBlur={(e) => {
                    const v = seconds(e.target.value)
                    const next = v === undefined ? null : Math.min(600, Math.max(0.2, v))
                    if (next !== s.seconds) set(i, { seconds: next })
                  }}
                />
              </Field>
              <Field label="Point">
                <input
                  className="input"
                  type="number"
                  defaultValue={s.points}
                  onBlur={(e) => {
                    const v = Math.round(Number(e.target.value))
                    if (e.target.value.trim() !== '' && Number.isFinite(v) && v !== s.points) set(i, { points: v })
                  }}
                />
              </Field>
              <button className={`btn min-h-10 px-3 ${test === i ? 'btn-on' : 'btn-ghost'}`} disabled={!media.url} onClick={() => setTest(test === i ? null : i)}>
                {test === i ? 'Stop' : 'Lyt'}
              </button>
              <button
                className="btn btn-ghost min-h-10 px-3"
                aria-label={`Fjern ${snippetLabel(s)}`}
                onClick={() => {
                  setTest(null)
                  onChange(list.length > 1 ? list.filter((_, k) => k !== i) : undefined)
                }}
              >
                ✕
              </button>
            </div>
          ))}
          {list.length < 4 && (
            <button className="btn btn-ghost min-h-10 self-start px-3" onClick={() => onChange([...list, { seconds: null, points: 1 }])}>
              + Tilføj bid
            </button>
          )}
          {test !== null && list[test] && file !== undefined && (
            <div className={played.kind === 'audio' ? 'hidden' : 'aspect-video w-full max-w-80 overflow-hidden rounded-lg'}>
              <MediaPlayer media={played} playing nonce={test} loop={list[test].seconds} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

/** Klik på billedet for at vælge, hvor der zoomes ind. */
function ZoomPicker({ q, onChange }: { q: Question; onChange: (z: NonNullable<Question['zoom']>) => void }) {
  const zoom = q.zoom!
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-white/60">Klik på billedet der, hvor zoomet skal starte.</p>
      <div className="relative self-start">
        <img
          src={q.media!.url}
          alt=""
          className="max-h-64 cursor-crosshair rounded-lg"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            onChange({ ...zoom, x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) })
          }}
        />
        <span
          className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-neon-pink"
          style={{ left: `${zoom.x}%`, top: `${zoom.y}%` }}
        />
      </div>
      <Field label={`Startzoom: ${zoom.start}x`}>
        <input
          type="range"
          min={2}
          max={15}
          step={1}
          defaultValue={zoom.start}
          onMouseUp={(e) => onChange({ ...zoom, start: Number(e.currentTarget.value) })}
          onTouchEnd={(e) => onChange({ ...zoom, start: Number(e.currentTarget.value) })}
          onKeyUp={(e) => onChange({ ...zoom, start: Number(e.currentTarget.value) })}
        />
      </Field>
    </div>
  )
}
