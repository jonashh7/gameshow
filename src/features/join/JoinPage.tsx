import { Camera, Check, FlipVertical2, ImagePlus, Plus, RotateCw, X } from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { newId, TEAM_COLORS } from '../../core/ids'
import { useShow } from '../../core/store'
import { supabase } from '../../core/supabase'
import { joinTeam } from '../../core/sync/remote'
import { canSignUp, MAX_TEAMS, type Team } from '../../core/types'
import { TeamBadge } from '../screen/Scenes'
import { CameraDialog } from './CameraDialog'
import { toTeamPhoto, turnPhoto } from './photo'

const NAME_MAX = 24
const mineKey = (showId: string) => `gameshow:${showId}:mit-hold`

function loadMine(showId: string): string | null {
  try {
    return localStorage.getItem(mineKey(showId))
  } catch {
    return null
  }
}

/** Siden bag QR-koden. Quizzens navn må ikke stå her: det afsløres først i introen. */
export function JoinPage() {
  const { showId = '' } = useParams()
  const connect = useShow((s) => s.connect)
  const { teams, live } = useShow((s) => s.snapshot)
  const [mine, setMine] = useState(() => loadMine(showId))

  useEffect(() => connect(showId), [connect, showId])
  useEffect(() => {
    document.title = 'Opret hold'
  }, [])

  // Slettes holdet i kontrolpanelet, kommer formularen tilbage.
  const myTeam = teams.find((t) => t.id === mine)
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-6 p-5 pb-12">
      {myTeam ? (
        <Joined team={myTeam} onAnother={canSignUp(live) && teams.length < MAX_TEAMS ? () => setMine(null) : null} />
      ) : !canSignUp(live) ? (
        <Message title="Tilmeldingen er lukket" text="Sig til værten, hvis I mangler et hold." />
      ) : teams.length >= MAX_TEAMS ? (
        <Message title="Alle pladser er taget" text="Der er ikke plads til flere hold." />
      ) : (
        <JoinForm
          showId={showId}
          teams={teams}
          onJoined={(id) => {
            try {
              localStorage.setItem(mineKey(showId), id)
            } catch {
              /* uden lager glemmes holdet blot ved genindlæsning */
            }
            setMine(id)
          }}
        />
      )}
    </main>
  )
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-4 pt-24 text-center">
      <h1 className="font-retro text-3xl font-black neon-pink">{title}</h1>
      <p className="text-white/70">{text}</p>
    </div>
  )
}

function Joined({ team, onAnother }: { team: Team; onAnother: (() => void) | null }) {
  return (
    <div className="flex flex-col items-center gap-6 pt-12 text-center">
      <h1 className="font-retro text-3xl font-black neon-cyan">I er med!</h1>
      <div className="rounded-2xl" style={{ boxShadow: `0 0 50px ${team.color}` }}>
        <TeamBadge team={team} size={220} />
      </div>
      <p className="max-w-full font-retro text-2xl font-black break-words" style={{ color: team.color }}>
        {team.name}
      </p>
      <p className="text-white/70">Kig op på skærmen. Vil I ændre noget, så sig det til værten.</p>
      {onAnother && (
        <button className="btn tone c-slate" onClick={onAnother}>
          <Plus size={18} /> Opret et hold mere
        </button>
      )}
    </div>
  )
}

function JoinForm({ showId, teams, onJoined }: { showId: string; teams: Team[]; onJoined: (id: string) => void }) {
  const dispatch = useShow((s) => s.dispatch)
  const refresh = useShow((s) => s.refresh)
  const [id] = useState(newId) // samme id ved nyt forsøg, så holdet ikke oprettes to gange
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [camera, setCamera] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const taken = teams.map((t) => t.color.toLowerCase())
  const color = picked && !taken.includes(picked) ? picked : null
  const glow = color ?? '#ffffff'

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>, mirror: boolean) => {
    const file = e.target.files?.[0]
    e.target.value = '' // så samme billede kan vælges igen
    if (!file) return
    setCamera(false)
    setError(null)
    try {
      setPhoto(await toTeamPhoto(file, { mirror }))
    } catch {
      setError('Billedet kunne ikke læses. Prøv et andet.')
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const n = name.trim()
    if (!n) return setError('Skriv et holdnavn.')
    if (!color) return setError('Vælg en farve.')
    const team: Team = { id, name: n, color, photoUrl: photo, sort: Math.max(0, ...teams.map((t) => t.sort + 1)) }
    setBusy(true)
    setError(null)
    try {
      if (supabase) {
        await joinTeam(supabase, showId, team)
        await refresh()
      } else dispatch({ type: 'team.add', team })
      onJoined(id)
    } catch (err) {
      setError((err as Error).message)
      void refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="flex flex-col gap-7" onSubmit={submit}>
      <header className="pt-4 text-center">
        <h1 className="font-retro text-3xl font-black neon-pink">Opret jeres hold</h1>
        <p className="mt-3 text-white/70">Kun én fra hvert hold skal gøre det.</p>
      </header>

      <label className="flex flex-col gap-2 font-semibold">
        Holdnavn
        <input
          className="rounded-xl border-2 bg-white/10 px-4 py-3 text-xl font-bold outline-none"
          style={{ borderColor: color ?? '#ffffff33' }}
          maxLength={NAME_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <fieldset>
        <legend className="mb-3 font-semibold">Neonfarve</legend>
        <div className="grid grid-cols-4 justify-items-center gap-4">
          {TEAM_COLORS.map((c, i) => {
            const isTaken = taken.includes(c)
            return (
              <button
                key={c}
                type="button"
                disabled={isTaken}
                aria-label={`${COLOR_NAMES[i]}${isTaken ? ' (taget)' : ''}`}
                aria-pressed={c === color}
                className={`flex size-16 items-center justify-center rounded-full text-black transition ${c === color ? 'scale-110 ring-4 ring-white' : ''} ${isTaken ? 'opacity-20' : ''}`}
                style={{ background: c, boxShadow: isTaken ? 'none' : `0 0 22px ${c}` }}
                onClick={() => setPicked(c)}
              >
                {isTaken ? <X size={30} /> : c === color ? <Check size={30} strokeWidth={4} /> : null}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <span className="font-semibold">
          Holdbillede <span className="font-normal text-white/50">(valgfrit)</span>
        </span>
        {photo && (
          <div className="relative self-center">
            <img src={photo} alt="Jeres holdbillede" className="size-48 rounded-2xl border-4 object-cover" style={{ borderColor: glow, boxShadow: `0 0 30px ${glow}88` }} />
            <button
              type="button"
              aria-label="Fjern billede"
              className="absolute -top-3 -right-3 flex size-11 items-center justify-center rounded-full bg-red-600"
              onClick={() => setPhoto(null)}
            >
              <X size={22} />
            </button>
          </div>
        )}
        {photo && (
          <div className="flex justify-center gap-3">
            <button type="button" className="btn tone c-slate" onClick={async () => setPhoto(await turnPhoto(photo, { mirror: true }))}>
              <FlipVertical2 size={18} /> Spejlvend
            </button>
            <button type="button" className="btn tone c-slate" onClick={async () => setPhoto(await turnPhoto(photo, { rotate: true }))}>
              <RotateCw size={18} /> Drej
            </button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn tone c-cyan" onClick={() => setCamera(true)}>
            <Camera size={20} /> Tag billede
          </button>
          <label className="btn tone c-purple cursor-pointer">
            <ImagePlus size={20} /> Upload
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pickPhoto(e, false)} />
          </label>
        </div>
      </div>

      {camera && (
        <CameraDialog
          onClose={() => setCamera(false)}
          onPhoto={(p) => {
            setPhoto(p)
            setCamera(false)
            setError(null)
          }}
          fallback={
            <label className="btn tone c-cyan solid cursor-pointer">
              <Camera size={20} /> Brug telefonens kamera
              <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => void pickPhoto(e, true)} />
            </label>
          }
        />
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-900/60 p-3 text-center">
          {error}
        </p>
      )}
      <button className="btn tone c-green solid min-h-16 text-xl font-black" disabled={busy}>
        {busy ? 'Opretter…' : 'Opret hold'}
      </button>
    </form>
  )
}

/** Samme rækkefølge som TEAM_COLORS. */
const COLOR_NAMES = ['Pink', 'Turkis', 'Gul', 'Lilla', 'Orange', 'Grøn', 'Rød', 'Blå']
