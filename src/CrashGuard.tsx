import { Component, type ReactNode } from 'react'
import { useShow } from './core/store'
import { setAsideLocal } from './core/sync/local'
import { emptySnapshot } from './core/types'

/**
 * Sikkerhedsnet: går en side ned, vises en besked i stedet for en tom side,
 * og den prøver selv igen hvert andet sekund, så showet kan køre videre.
 */
export class CrashGuard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  private timer: ReturnType<typeof setTimeout> | undefined
  private lastCrash = 0

  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch() {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      // Begynd forfra med data fra databasen. Går det galt igen lige efter, er det den lokale kopi,
      // der er i stykker, så den lægges til side.
      const { showId } = useShow.getState().snapshot
      if (Date.now() - this.lastCrash < 10_000) setAsideLocal(showId)
      this.lastCrash = Date.now()
      useShow.setState({ snapshot: emptySnapshot(showId) })
      this.setState({ error: null })
    }, 2000)
  }
  componentWillUnmount() {
    clearTimeout(this.timer)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-black">Øjeblik, siden prøver igen…</h1>
        <p className="max-w-md text-white/70">Bliver det ved, så luk alle andre vinduer med quizzen, og genindlæs siden her.</p>
        <button className="btn btn-pink" onClick={() => window.location.reload()}>
          Genindlæs
        </button>
        <p className="text-xs text-white/40">{this.state.error.message}</p>
      </div>
    )
  }
}
