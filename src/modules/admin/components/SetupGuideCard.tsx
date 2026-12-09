import clsx from 'clsx'
import { Card } from '../../../global/components/Card'

interface SetupStep {
  position: string
  title: string
  description: string
  isCurrent?: boolean
}

const SETUP_STEPS: SetupStep[] = [
  { position: '01', title: 'Configure a votação', description: 'Nome, descrição e período.', isCurrent: true },
  { position: '02', title: 'Adicione os grupos', description: 'Quem vai participar da disputa.' },
  { position: '03', title: 'Defina os critérios', description: 'O que importa na avaliação.' },
  { position: '04', title: 'Convide os jurados', description: 'Compartilhe um único acesso.' },
]

export function SetupGuideCard() {
  return (
    <Card className="flex flex-col gap-[18px] p-6">
      <h2 className="text-fs16 font-semibold text-ink">Tudo pronto em 4 passos</h2>

      <ol className="flex flex-col gap-[18px]">
        {SETUP_STEPS.map(({ position, title, description, isCurrent }) => (
          <li key={position} className="flex items-start gap-3">
            <span className={clsx('text-fs12 font-semibold', isCurrent ? 'text-brand-dark' : 'text-muted')}>
              {position}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <p className="text-fs13 font-medium text-ink">{title}</p>
              <p className="text-fs11 text-muted">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
