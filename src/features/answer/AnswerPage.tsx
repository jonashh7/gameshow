import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const MAX_LENGTH = 200
const MIN_SIZE = 20
const MAX_SIZE = 260

/**
 * Svarskiltet bag QR-koden: skriv et svar, og hold telefonen op, så værten kan læse det.
 * Intet sendes nogen steder hen; svaret findes kun på telefonen.
 */
export function AnswerPage() {
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)

  useEffect(() => {
    document.title = 'Skriv jeres svar'
  }, [])

  if (shown) return <Sign text={text.trim()} onEdit={() => setShown(false)} />

  return (
    <form
      className="mx-auto flex max-w-md flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) setShown(true)
      }}
    >
      <label className="flex flex-col gap-4 text-center font-retro text-2xl font-black neon-pink">
        Skriv jeres svar
        <textarea
          className="h-36 w-full resize-none rounded-xl border-2 border-neon-cyan bg-white/10 px-4 py-3 text-left font-sans text-3xl font-bold text-white outline-none"
          style={{ textShadow: 'none' }}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <button className="btn tone c-green solid min-h-16 text-xl font-black" disabled={!text.trim()}>
        Vis svaret stort
      </button>
      {text && (
        <button type="button" className="btn tone c-slate" onClick={() => setText('')}>
          Slet og skriv et nyt
        </button>
      )}
    </form>
  )
}

/** Svaret så stort, som det kan være på skærmen. Et tryk går tilbage til feltet. */
function Sign({ text, onEdit }: { text: string; onEdit: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const outer = box.current!
    const inner = words.current!
    const fit = () => {
      inner.style.overflowWrap = 'normal'
      const fits = () => inner.scrollWidth <= outer.clientWidth && inner.scrollHeight <= outer.clientHeight
      let low = MIN_SIZE
      let high = MAX_SIZE
      while (low < high) {
        const mid = Math.ceil((low + high) / 2)
        inner.style.fontSize = `${mid}px`
        if (fits()) low = mid
        else high = mid - 1
      }
      inner.style.fontSize = `${low}px`
      // Et ord deles kun, hvis det ikke engang kan være der med den mindste skrift.
      if (!fits()) inner.style.overflowWrap = 'anywhere'
    }
    fit()
    // Når telefonen vendes, tastaturet lukker, eller skrifttypen er hentet, passer størrelsen ikke længere.
    const watch = new ResizeObserver(fit)
    watch.observe(outer)
    void document.fonts.ready.then(fit)
    return () => watch.disconnect()
  }, [text])

  return (
    <button type="button" className="fixed inset-0 flex flex-col gap-3 bg-black p-4 text-white" onClick={onEdit}>
      <div ref={box} className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
        <div ref={words} className="w-full text-center leading-[1.1] font-extrabold whitespace-pre-line">
          {text}
        </div>
      </div>
      <span className="w-full shrink-0 pb-2 text-center text-sm text-white/50">Tryk for at rette</span>
    </button>
  )
}
