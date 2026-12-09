import clsx from 'clsx'

interface JuryHeadingProps {
  eyebrow?: string
  /** Aceita quebras de linha (`\n`) para reproduzir a divisão do título no design. */
  title: string
  className?: string
}

export function JuryHeading({ eyebrow, title, className = 'gap-[18px]' }: JuryHeadingProps) {
  return (
    <div className={clsx('flex flex-col', className)}>
      {eyebrow ? <p className="text-fs10 font-semibold text-brand">{eyebrow}</p> : null}
      <h1 className="whitespace-pre-line text-fs28 font-bold text-ink">{title}</h1>
    </div>
  )
}
