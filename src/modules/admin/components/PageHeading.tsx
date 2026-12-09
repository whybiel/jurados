import type { ReactNode } from 'react'

interface PageHeadingProps {
  title: string
  description: string
  action?: ReactNode
}

export function PageHeading({ title, description, action }: PageHeadingProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col gap-3">
        <h1 className="text-fs30 font-semibold text-ink">{title}</h1>
        <p className="text-fs14 text-muted">{description}</p>
      </div>
      {action}
    </div>
  )
}
