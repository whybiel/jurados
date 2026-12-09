import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../../../global/components/Logo'

interface JuryLayoutProps {
  /** Quando informado, exibe um link de volta no cabeçalho em vez do rótulo "Área do jurado". */
  backTo?: string
  backLabel?: string
  /** Área fixa na base da tela (botões de ação). */
  footer?: ReactNode
  contentClassName?: string
  children: ReactNode
}

function JuryHeader({ backTo, backLabel }: { backTo?: string; backLabel: string }) {
  if (backTo) {
    return (
      <header className="flex h-[88px] shrink-0 items-center justify-between px-6 md:h-[100px] md:px-10">
        <Link
          to={backTo}
          className="whitespace-pre py-[10px] text-fs12 font-medium text-muted transition-colors hover:text-ink"
        >
          {backLabel}
        </Link>
        <Logo size="sm" />
      </header>
    )
  }

  return (
    <header className="flex h-[88px] shrink-0 items-center justify-between px-6 md:h-[100px] md:px-10">
      <Logo size="md" />
      <span className="text-fs9 font-semibold text-muted">ÁREA DO JURADO</span>
    </header>
  )
}

export function JuryLayout({
  backTo,
  backLabel = '←  Grupos',
  footer,
  contentClassName = 'pt-6',
  children,
}: JuryLayoutProps) {
  return (
    <div className="flex min-h-screen justify-center bg-surface px-0 py-0 md:px-6 md:py-8">
      <div className="flex min-h-screen w-full max-w-[390px] flex-col bg-white md:min-h-[calc(100vh-64px)] md:max-w-[720px] md:overflow-hidden md:rounded-[24px] md:border md:border-line md:shadow-card">
        <JuryHeader backTo={backTo} backLabel={backLabel} />
        <main className={clsx('mx-auto flex w-full max-w-[560px] flex-1 flex-col px-6 md:px-10', contentClassName)}>
          {children}
        </main>
        {footer ? (
          <footer className="sticky bottom-0 mx-auto w-full max-w-[560px] bg-white px-6 pb-[22px] pt-4 md:px-10">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  )
}
