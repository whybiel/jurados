import clsx from 'clsx'
import { useId, type ComponentProps } from 'react'

interface TextAreaProps extends ComponentProps<'textarea'> {
  label: string
  errorMessage?: string
  hint?: string
}

export function TextArea({ label, errorMessage, hint, className, ...textAreaProps }: TextAreaProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-fs12 font-medium text-ink">
        {label}
      </label>
      <textarea
        id={inputId}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? errorId : hint ? hintId : undefined}
        className={clsx(
          'w-full resize-y rounded-field border border-line-strong bg-white px-[14px] py-3 text-fs13 text-ink outline-none transition-colors placeholder:text-muted hover:border-muted focus:border-brand aria-[invalid=true]:border-brand',
          className,
        )}
        {...textAreaProps}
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
