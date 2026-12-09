import { createPortal } from 'react-dom'
import { Logo } from '../../../global/components/Logo'
import { Spinner } from '../../../global/components/Spinner'

interface JurySubmittingOverlayProps {
  open: boolean
}

export function JurySubmittingOverlay({ open }: JurySubmittingOverlayProps) {
  if (!open || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      role="alertdialog"
      aria-busy="true"
      aria-live="assertive"
      aria-label="Enviando avaliação"
      className="fixed inset-0 z-50 flex items-center justify-center bg-white"
    >
      <div className="flex w-full max-w-[390px] flex-col items-center px-6 text-center md:max-w-[480px]">
        <Logo size="md" />
        <div className="mt-5 flex items-center gap-3 rounded-control bg-brand px-5 py-[13px] text-fs14 font-semibold text-white">
          <Spinner label="Enviando" />
          Enviando avaliação
        </div>
        <p className="mt-5 text-fs13 text-muted">Só um instante. Estamos concluindo o envio.</p>
      </div>
    </div>,
    document.body,
  )
}
