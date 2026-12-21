import { TriangleAlert } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

/** Pop-up der skal bekræftes aktivt. Esc eller klik udenfor annullerer. */
export function ConfirmDialog(props: {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [props])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={props.onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-red-500/60 bg-[#1a0d26] p-5 shadow-[0_0_60px_#ef444455]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 text-xl font-black text-red-300">
          <TriangleAlert size={28} /> {props.title}
        </div>
        <div className="flex flex-col gap-3 text-white/80">{props.children}</div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn tone c-slate" onClick={props.onCancel} autoFocus>
            Annullér
          </button>
          <button className="btn tone c-red solid" onClick={props.onConfirm}>
            {props.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
