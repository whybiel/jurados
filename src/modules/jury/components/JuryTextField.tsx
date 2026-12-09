import { useId, type ComponentProps } from 'react'

interface JuryTextFieldProps extends ComponentProps<'input'> {
  label: string
  errorMessage?: string
}

export function JuryTextField({ label, errorMessage, ...inputProps }: JuryTextFieldProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`

  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={inputId} className="text-fs12 font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? errorId : undefined}
        className="rounded-control border border-line-strong bg-white px-[14px] py-[13px] text-fs14 text-ink outline-none transition-colors hover:border-muted focus:border-brand aria-[invalid=true]:border-brand"
        {...inputProps}
      />
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-fs11 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
