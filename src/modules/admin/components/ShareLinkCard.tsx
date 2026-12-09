import { useMemo, useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import type { Voting } from '../../voting/types/voting'
import { buildJuryAccessLink } from '../utils/juryAccessLink'

interface AccessStep {
  title: string
  description: string
}

const ACCESS_STEPS: AccessStep[] = [
  { title: 'Compartilhe o link ou o QR Code', description: 'Os dois levam à identificação do jurado.' },
  { title: 'O jurado informa nome e sobrenome', description: 'Sem cadastro, e-mail ou senha para começar a avaliar.' },
  { title: 'Cada grupo recebe uma avaliação', description: 'Notas por critério, revisão e confirmação de envio.' },
]

export function ShareLinkCard({ voting }: { voting: Voting }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')

  const juryLink = useMemo(() => buildJuryAccessLink(voting.id), [voting.id])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(juryLink)
      setCopyState('copied')
      window.setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('error')
      window.setTimeout(() => setCopyState('idle'), 2500)
    }
  }

  return (
    <Card className="flex flex-col gap-5 p-6">
      <h2 className="text-fs18 font-semibold text-ink">Um link, todos os jurados</h2>
      <p className="text-fs13 text-muted">Envie pelo WhatsApp, e-mail ou pelo canal do seu evento.</p>

      <div className="rounded-control border border-line bg-surface px-4 py-[15px]">
        <p className="text-fs11 text-muted">{`Acesso do jurado · ${voting.name}`}</p>
        <p className="mt-1 break-all text-fs13 font-medium text-ink">{juryLink}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={handleCopyLink}>
          {copyState === 'copied' ? 'Link copiado!' : 'Copiar link'}
        </Button>
        {copyState === 'error' ? (
          <p className="text-fs11 text-brand-dark">Não foi possível copiar. Selecione o link acima.</p>
        ) : (
          <p className="text-fs11 text-muted">Copie e compartilhe com os jurados.</p>
        )}
      </div>

      <ol className="flex flex-col gap-5 border-t border-line pt-[13px]">
        {ACCESS_STEPS.map(({ title, description }, index) => (
          <li key={title} className="flex items-start gap-[14px]">
            <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-fs12 font-semibold text-brand-dark">
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-fs13 font-medium text-ink">{title}</p>
              <p className="text-fs11 text-muted">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
