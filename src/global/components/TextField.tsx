import clsx from 'clsx'
import { useId, type ComponentProps } from 'react'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  errorMessage?: string
  hint?: string
}

export function TextField({ label, errorMessage, hint, className, ...inputProps }: TextFieldProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-fs12 font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? errorId : hint ? hintId : undefined}
        className={clsx(
          'w-full rounded-field border border-line-strong bg-white px-[14px] py-3 text-fs13 text-ink outline-none transition-colors placeholder:text-muted hover:border-muted focus:border-brand aria-[invalid=true]:border-brand',
          className,
        )}
        {...inputProps}
      />
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-fs11 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
      {!errorMessage && hint ? (
        <p id={hintId} className="text-fs11 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
