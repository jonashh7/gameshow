import { QRCodeSVG } from 'qrcode.react'
import type { PhoneAnswer } from '../../core/content'

/** QR-koden til svarskiltet på telefonen. */
export function PhoneQr({ kind }: { kind: PhoneAnswer }) {
  return (
    <div className="flex items-center gap-12 text-left">
      <div className="rounded-[28px] bg-white p-7 shadow-[0_0_70px_#00f0ffaa]">
        <QRCodeSVG value={`${window.location.origin}${import.meta.env.BASE_URL}svar`} size={360} level="M" />
      </div>
      <p className="font-retro text-[48px] leading-tight font-black neon-cyan">
        {kind === 'yesno' ? 'Scan, svar JA eller NEJ,' : 'Scan, skriv jeres svar,'}
        <br />
        og hold mobilen op
      </p>
    </div>
  )
}
