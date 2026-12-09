interface SectionIntroProps {
  title: string
  description: string
}

/** Título de seção (21px) com descrição, usado nas etapas de configuração da votação. */
export function SectionIntro({ title, description }: SectionIntroProps) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-fs21 font-semibold text-ink">{title}</h2>
      <p className="text-fs13 text-muted">{description}</p>
    </div>
  )
}
