import { useState } from 'react'
import { supabase } from '../../core/supabase'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="mx-auto mt-16 flex max-w-sm flex-col gap-3 p-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!supabase) return
        setBusy(true)
        setError(null)
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        setBusy(false)
        if (error) setError('Forkert e-mail eller adgangskode.')
      }}
    >
      <h1 className="mb-2 text-2xl font-extrabold">Log ind som host</h1>
      <input
        className="rounded-xl bg-white/10 px-4 py-3"
        type="email"
        autoComplete="username"
        placeholder="E-mail"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        className="rounded-xl bg-white/10 px-4 py-3"
        type="password"
        autoComplete="current-password"
        placeholder="Adgangskode"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p className="text-red-400">{error}</p>}
      <button className="btn btn-pink" disabled={busy}>
        {busy ? 'Logger ind…' : 'Log ind'}
      </button>
      <p className="text-sm text-white/50">Brugeren oprettes i Supabase under Authentication → Users.</p>
    </form>
  )
}
