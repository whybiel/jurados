import clsx from 'clsx'
import { useId } from 'react'

interface DisplayFieldProps {
  label: string
  value: string
  hint?: string
  className?: string
}

/** Campo somente leitura com a aparência dos inputs do protótipo. */
export function DisplayField({ label, value, hint, className }: DisplayFieldProps) {
  const labelId = useId()

  return (
    <div className={clsx('flex flex-col gap-2', className)}>
      <span id={labelId} className="text-fs12 font-medium text-ink">
        {label}
      </span>
      <div
        role="textbox"
        aria-readonly="true"
        aria-labelledby={labelId}
        className="whitespace-pre-wrap rounded-field border border-line-strong bg-white px-[14px] py-3 text-fs13 text-ink transition-colors hover:border-muted"
      >
        {value}
      </div>
      {hint ? <p className="text-fs11 text-muted">{hint}</p> : null}
    </div>
  )
}
